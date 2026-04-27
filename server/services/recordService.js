/**
 * ORIGIN Medical Record Service
 * Handles encrypted medical records with immutable ledger
 */

const db = require('../database/connection');
const { EncryptionService } = require('./encryptionService');
const { logger } = require('../utils/logger');

class RecordService {
  constructor() {
    this.encryption = new EncryptionService();
  }

  /**
   * Create medical record
   * Encrypts data and stores in database
   */
  async createRecord(userId, recordData, userPublicKey, sourceInfo = {}) {
    try {
      // Get next sequence number for ledger chain
      const seqResult = await db.query(`
        SELECT COALESCE(MAX(sequence_number), 0) + 1 as next_seq
        FROM medical_records
        WHERE user_id = $1
      `, [userId]);
      
      const sequenceNumber = seqResult.rows[0].next_seq;

      // Get previous hash for chain
      const prevHashResult = await db.query(`
        SELECT integrity_hash 
        FROM medical_records 
        WHERE user_id = $1 
        ORDER BY sequence_number DESC 
        LIMIT 1
      `, [userId]);
      
      const previousHash = prevHashResult.rows.length > 0 
        ? prevHashResult.rows[0].integrity_hash 
        : '0000000000000000000000000000000000000000000000000000000000000000';

      // Encrypt record data
      const encrypted = this.encryption.encryptMedicalRecord(
        recordData.data,
        userPublicKey
      );

      // Compute integrity hash
      const integrityData = {
        userId,
        sequenceNumber,
        previousHash,
        recordType: recordData.type,
        encryptedData: encrypted.encryptedData,
        encryptedKey: encrypted.encryptedKey,
        sourceId: sourceInfo.sourceId,
        timestamp: new Date().toISOString()
      };
      
      const integrityHash = this.encryption.computeHash(JSON.stringify(integrityData));

      // Insert record
      const result = await db.query(`
        INSERT INTO medical_records (
          user_id, record_type, encrypted_data, encrypted_key, data_hash,
          sequence_number, previous_hash, integrity_hash, source_id, source_type,
          source_signature, status, record_date, created_at, trust_score, verification_status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW(), $14, $15)
        RETURNING id, sequence_number, integrity_hash, created_at
      `, [
        userId,
        recordData.type,
        encrypted.encryptedData,
        encrypted.encryptedKey,
        encrypted.dataHash,
        sequenceNumber,
        previousHash,
        integrityHash,
        sourceInfo.sourceId,
        sourceInfo.sourceType,
        sourceInfo.signature,
        'active',
        recordData.recordDate || new Date().toISOString().split('T')[0],
        sourceInfo.trustScore || 50,
        sourceInfo.verified ? 'verified' : 'pending'
      ]);

      const record = result.rows[0];

      logger.info(`Record created: ${record.id} (seq: ${record.sequence_number}) for user ${userId}`);

      return {
        id: record.id,
        sequenceNumber: record.sequence_number,
        integrityHash: record.integrity_hash,
        createdAt: record.created_at,
        previousHash,
        encryptedData: encrypted.encryptedData,
        encryptedKey: encrypted.encryptedKey
      };

    } catch (error) {
      logger.error('Failed to create record:', error);
      throw error;
    }
  }

  /**
   * Get record by ID
   * Returns encrypted data (client must decrypt with private key)
   */
  async getRecord(recordId, requesterId) {
    try {
      // Check access permission
      const hasAccess = await this.checkRecordAccess(recordId, requesterId);
      if (!hasAccess) {
        throw new Error('Access denied');
      }

      const result = await db.query(`
        SELECT 
          mr.*,
          u.origin_id,
          s.name as source_name,
          s.source_type,
          s.trust_score as source_trust_score
        FROM medical_records mr
        JOIN users u ON mr.user_id = u.id
        LEFT JOIN sources s ON mr.source_id = s.id
        WHERE mr.id = $1
      `, [recordId]);

      if (result.rows.length === 0) {
        return null;
      }

      const row = result.rows[0];

      // Check if superseded
      let supersededBy = null;
      if (row.superseded_by_id) {
        const superResult = await db.query(`
          SELECT id, record_type, created_at
          FROM medical_records WHERE id = $1
        `, [row.superseded_by_id]);
        
        if (superResult.rows.length > 0) {
          supersededBy = superResult.rows[0];
        }
      }

      return {
        id: row.id,
        userId: row.user_id,
        originId: row.origin_id,
        type: row.record_type,
        encryptedData: row.encrypted_data,
        encryptedKey: row.encrypted_key,
        dataHash: row.data_hash,
        sequenceNumber: row.sequence_number,
        previousHash: row.previous_hash,
        integrityHash: row.integrity_hash,
        status: row.status,
        supersededBy,
        source: {
          id: row.source_id,
          name: row.source_name,
          type: row.source_type,
          trustScore: row.source_trust_score
        },
        trustScore: row.trust_score,
        verificationStatus: row.verification_status,
        recordDate: row.record_date,
        createdAt: row.created_at
      };

    } catch (error) {
      logger.error('Failed to get record:', error);
      throw error;
    }
  }

  /**
   * Get user's medical records
   */
  async getUserRecords(userId, options = {}) {
    try {
      const { 
        type, 
        status = 'active', 
        fromDate, 
        toDate, 
        limit = 100, 
        offset = 0 
      } = options;

      let query = `
        SELECT 
          mr.id, mr.record_type, mr.data_hash, mr.sequence_number,
          mr.previous_hash, mr.integrity_hash, mr.status,
          mr.source_id, mr.source_type, mr.source_signature,
          mr.trust_score, mr.verification_status, mr.record_date,
          mr.created_at, mr.superseded_by_id, mr.dispute_reason,
          s.name as source_name
        FROM medical_records mr
        LEFT JOIN sources s ON mr.source_id = s.id
        WHERE mr.user_id = $1
      `;
      
      const params = [userId];
      let paramCount = 1;

      if (status !== 'all') {
        paramCount++;
        query += ` AND mr.status = $${paramCount}`;
        params.push(status);
      }

      if (type) {
        paramCount++;
        query += ` AND mr.record_type = $${paramCount}`;
        params.push(type);
      }

      if (fromDate) {
        paramCount++;
        query += ` AND mr.record_date >= $${paramCount}`;
        params.push(fromDate);
      }

      if (toDate) {
        paramCount++;
        query += ` AND mr.record_date <= $${paramCount}`;
        params.push(toDate);
      }

      query += ` ORDER BY mr.sequence_number DESC`;

      paramCount++;
      query += ` LIMIT $${paramCount}`;
      params.push(limit);

      paramCount++;
      query += ` OFFSET $${paramCount}`;
      params.push(offset);

      const result = await db.query(query, params);

      // Get total count
      const countResult = await db.query(`
        SELECT COUNT(*) as total FROM medical_records WHERE user_id = $1
      `, [userId]);

      return {
        records: result.rows.map(row => ({
          id: row.id,
          type: row.record_type,
          dataHash: row.data_hash,
          sequenceNumber: row.sequence_number,
          integrityHash: row.integrity_hash,
          status: row.status,
          source: {
            id: row.source_id,
            name: row.source_name,
            type: row.source_type
          },
          trustScore: row.trust_score,
          verificationStatus: row.verification_status,
          recordDate: row.record_date,
          createdAt: row.created_at,
          hasDispute: !!row.dispute_reason,
          isSuperseded: !!row.superseded_by_id
        })),
        total: parseInt(countResult.rows[0].total),
        limit,
        offset
      };

    } catch (error) {
      logger.error('Failed to get user records:', error);
      throw error;
    }
  }

  /**
   * Add correction to record
   */
  async addCorrection(originalRecordId, correctionData, userId, userPublicKey) {
    try {
      // Get original record
      const original = await this.getRecord(originalRecordId, userId);
      if (!original) {
        throw new Error('Original record not found');
      }

      // Mark original as superseded
      await db.query(`
        UPDATE medical_records
        SET status = 'superseded', superseded_by_id = NULL
        WHERE id = $1
      `, [originalRecordId]);

      // Create correction record
      const correctionRecord = {
        type: 'correction',
        data: {
          correctsEntry: originalRecordId,
          originalData: { hash: original.dataHash },
          correctedData: correctionData.correctedData,
          reason: correctionData.reason,
          correctedBy: userId
        },
        recordDate: new Date().toISOString().split('T')[0]
      };

      const newRecord = await this.createRecord(
        original.userId,
        correctionRecord,
        userPublicKey,
        {
          sourceId: correctionData.sourceId,
          sourceType: correctionData.sourceType || 'system',
          trustScore: correctionData.trustScore
        }
      );

      // Link original to correction
      await db.query(`
        UPDATE medical_records
        SET superseded_by_id = $1
        WHERE id = $2
      `, [newRecord.id, originalRecordId]);

      logger.info(`Correction added: ${newRecord.id} for ${originalRecordId}`);

      return newRecord;

    } catch (error) {
      logger.error('Failed to add correction:', error);
      throw error;
    }
  }

  /**
   * Add dispute to record
   */
  async addDispute(recordId, disputeData, patientId) {
    try {
      const result = await db.query(`
        UPDATE medical_records
        SET 
          status = 'disputed',
          dispute_reason = $1,
          dispute_status = 'open'
        WHERE id = $2 AND user_id = $3
        RETURNING *
      `, [disputeData.reason, recordId, patientId]);

      if (result.rows.length === 0) {
        throw new Error('Record not found or unauthorized');
      }

      // Create dispute log entry
      await db.query(`
        INSERT INTO medical_records (
          user_id, record_type, encrypted_data, encrypted_key, data_hash,
          sequence_number, previous_hash, integrity_hash, status, record_date, created_at
        ) SELECT 
          $1, 'dispute', $2, $3, $4,
          (SELECT COALESCE(MAX(sequence_number), 0) + 1 FROM medical_records WHERE user_id = $1),
          integrity_hash, $5, 'active', CURRENT_DATE, NOW()
        FROM medical_records WHERE id = $6
      `, [
        patientId,
        JSON.stringify({ disputeRecordId: recordId, reason: disputeData.reason }),
        'dispute-key',
        this.encryption.computeHash(disputeData.reason),
        this.encryption.computeHash(JSON.stringify({ action: 'dispute', recordId })),
        recordId
      ]);

      logger.info(`Dispute added: ${recordId} by ${patientId}`);

      return {
        recordId,
        status: 'disputed',
        disputeStatus: 'open'
      };

    } catch (error) {
      logger.error('Failed to add dispute:', error);
      throw error;
    }
  }

  /**
   * Verify ledger integrity
   */
  async verifyLedgerIntegrity(userId) {
    try {
      const records = await db.query(`
        SELECT id, sequence_number, encrypted_data, encrypted_key,
               previous_hash, integrity_hash, created_at
        FROM medical_records
        WHERE user_id = $1
        ORDER BY sequence_number ASC
      `, [userId]);

      const issues = [];

      // Verify each record's hash
      for (const record of records.rows) {
        const integrityData = {
          userId,
          sequenceNumber: record.sequence_number,
          previousHash: record.previous_hash,
          encryptedData: record.encrypted_data,
          encryptedKey: record.encrypted_key,
          timestamp: record.created_at
        };

        const computedHash = this.encryption.computeHash(JSON.stringify(integrityData));

        if (computedHash !== record.integrity_hash) {
          issues.push({
            type: 'hash_mismatch',
            recordId: record.id,
            sequence: record.sequence_number,
            expected: record.integrity_hash,
            actual: computedHash
          });
        }
      }

      // Verify chain
      for (let i = 1; i < records.rows.length; i++) {
        const current = records.rows[i];
        const previous = records.rows[i - 1];

        if (current.previous_hash !== previous.integrity_hash) {
          issues.push({
            type: 'chain_break',
            recordId: current.id,
            sequence: current.sequence_number,
            expectedPrevious: previous.integrity_hash,
            actualPrevious: current.previous_hash
          });
        }
      }

      return {
        userId,
        isValid: issues.length === 0,
        totalRecords: records.rows.length,
        issues,
        lastVerified: new Date().toISOString()
      };

    } catch (error) {
      logger.error('Failed to verify ledger:', error);
      throw error;
    }
  }

  /**
   * Detect conflicts in user records
   */
  async detectConflicts(userId) {
    try {
      // Get all diagnoses
      const diagnoses = await db.query(`
        SELECT 
          mr.id, mr.record_type, mr.encrypted_data, mr.data_hash,
          mr.source_id, mr.record_date, mr.created_at,
          s.name as source_name, s.trust_score
        FROM medical_records mr
        LEFT JOIN sources s ON mr.source_id = s.id
        WHERE mr.user_id = $1 
        AND mr.record_type = 'diagnosis'
        AND mr.status = 'active'
        ORDER BY mr.created_at DESC
      `, [userId]);

      const conflicts = [];
      const byCondition = new Map();

      // Group by condition (would need to decrypt to get condition, 
      // so we use data_hash as proxy for now)
      // In production: decrypt and extract condition

      // For now, check for multiple diagnoses from different sources
      const sources = [...new Set(diagnoses.rows.map(d => d.source_id))];
      
      if (sources.length > 1 && diagnoses.rows.length > 1) {
        conflicts.push({
          type: 'multiple_sources',
          message: 'Diagnoses from multiple sources exist',
          sources: sources.length,
          totalDiagnoses: diagnoses.rows.length,
          recommendation: 'review_timeline'
        });
      }

      return {
        userId,
        conflicts,
        totalDiagnoses: diagnoses.rows.length,
        requiresReview: conflicts.length > 0
      };

    } catch (error) {
      logger.error('Failed to detect conflicts:', error);
      throw error;
    }
  }

  // ============================================
  // ACCESS CONTROL
  // ============================================

  async checkRecordAccess(recordId, requesterId) {
    try {
      // Get record owner
      const recordResult = await db.query(`
        SELECT user_id FROM medical_records WHERE id = $1
      `, [recordId]);

      if (recordResult.rows.length === 0) {
        return false;
      }

      const ownerId = recordResult.rows[0].user_id;

      // Own records
      if (ownerId === requesterId) {
        return true;
      }

      // Check family delegation
      const familyResult = await db.query(`
        SELECT permissions FROM family_links
        WHERE owner_user_id = $1 
        AND member_user_id = $2
        AND status = 'active'
      `, [ownerId, requesterId]);

      if (familyResult.rows.length > 0) {
        const perms = familyResult.rows[0].permissions;
        return perms.view === true;
      }

      // Check shared access
      const sharedResult = await db.query(`
        SELECT access_level FROM shared_access
        WHERE user_id = $1
        AND (granted_to_id = $2 OR granted_to_email = $3)
        AND status = 'active'
        AND expires_at > NOW()
      `, [ownerId, requesterId, '']);

      return sharedResult.rows.length > 0;

    } catch (error) {
      logger.error('Access check failed:', error);
      return false;
    }
  }
}

module.exports = {
  RecordService
};
