/**
 * ORIGIN Hospital Service
 * Handles hospital registration, verification, and write operations
 */

const db = require('../database/connection');
const { KeyManagementService } = require('./keyManagementService');
const { RecordService } = require('./recordService');
const { logger } = require('../utils/logger');

class HospitalService {
  constructor() {
    this.keyService = new KeyManagementService();
    this.recordService = new RecordService();
  }

  /**
   * Register new hospital
   */
  async registerHospital(hospitalData) {
    try {
      // Generate API credentials
      const apiKey = this.generateApiKey();
      const apiKeyHash = this.hashApiKey(apiKey);

      // Generate signing keys
      const { publicKey, privateKey } = await this.keyService.generateHospitalKeyPair();

      // Create source entry
      const result = await db.query(`
        INSERT INTO sources (
          source_type, source_code, name, name_local, description,
          country_code, region, city, address, license_number,
          license_expiry, accreditation, specialties,
          phone, email, website, public_key, api_key_hash,
          trust_score, base_trust_score, verification_status, status, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, NOW())
        RETURNING id, source_code, name, created_at
      `, [
        'hospital',
        hospitalData.sourceCode || this.generateSourceCode('HSP', hospitalData.countryCode),
        hospitalData.name,
        hospitalData.nameLocal,
        hospitalData.description,
        hospitalData.countryCode,
        hospitalData.region,
        hospitalData.city,
        hospitalData.address,
        hospitalData.licenseNumber,
        hospitalData.licenseExpiry,
        hospitalData.accreditations || [],
        hospitalData.specialties || [],
        hospitalData.phone,
        hospitalData.email,
        hospitalData.website,
        publicKey,
        apiKeyHash,
        hospitalData.trustScore || 60,
        hospitalData.trustScore || 60,
        'pending',
        'active'
      ]);

      const hospital = result.rows[0];

      logger.info(`Hospital registered: ${hospital.source_code} (${hospital.id})`);

      return {
        id: hospital.id,
        sourceCode: hospital.source_code,
        name: hospital.name,
        apiKey, // Give to hospital once
        privateKey, // Give to hospital once
        publicKey,
        createdAt: hospital.created_at
      };

    } catch (error) {
      logger.error('Failed to register hospital:', error);
      throw error;
    }
  }

  /**
   * Verify hospital by admin
   */
  async verifyHospital(hospitalId, adminId, verificationData) {
    try {
      const result = await db.query(`
        UPDATE sources
        SET 
          verification_status = 'verified',
          verified_at = NOW(),
          verified_by = $2,
          trust_score = $3,
          base_trust_score = $3
        WHERE id = $1
        RETURNING id, source_code, name, trust_score
      `, [hospitalId, adminId, verificationData.trustScore || 80]);

      if (result.rows.length === 0) {
        throw new Error('Hospital not found');
      }

      const hospital = result.rows[0];

      logger.info(`Hospital verified: ${hospital.source_code} by admin ${adminId}`);

      return {
        id: hospital.id,
        sourceCode: hospital.source_code,
        trustScore: hospital.trust_score,
        verified: true
      };

    } catch (error) {
      logger.error('Failed to verify hospital:', error);
      throw error;
    }
  }

  /**
   * Get hospital by API key
   */
  async getHospitalByApiKey(apiKey) {
    try {
      const apiKeyHash = this.hashApiKey(apiKey);

      const result = await db.query(`
        SELECT 
          id, source_code, name, source_type, country_code, region, city,
          public_key, trust_score, verification_status, status,
          total_entries, disputed_entries, corrected_entries
        FROM sources
        WHERE api_key_hash = $1
      `, [apiKeyHash]);

      if (result.rows.length === 0) {
        return null;
      }

      const row = result.rows[0];

      // Update last activity
      await db.query(`
        UPDATE sources SET last_entry_at = NOW() WHERE id = $1
      `, [row.id]);

      return {
        id: row.id,
        sourceCode: row.source_code,
        name: row.name,
        type: row.source_type,
        countryCode: row.country_code,
        region: row.region,
        city: row.city,
        publicKey: row.public_key,
        trustScore: row.trust_score,
        verificationStatus: row.verification_status,
        status: row.status,
        metrics: {
          totalEntries: row.total_entries,
          disputedEntries: row.disputed_entries,
          correctedEntries: row.corrected_entries
        }
      };

    } catch (error) {
      logger.error('Failed to get hospital by API key:', error);
      throw error;
    }
  }

  /**
   * Submit medical record as hospital
   */
  async submitRecord(apiKey, recordData) {
    try {
      // Verify hospital
      const hospital = await this.getHospitalByApiKey(apiKey);
      if (!hospital) {
        throw new Error('Invalid API key');
      }

      if (hospital.verificationStatus !== 'verified') {
        throw new Error('Hospital not verified');
      }

      if (hospital.status !== 'active') {
        throw new Error('Hospital account suspended');
      }

      // Get patient by origin ID
      const patientResult = await db.query(`
        SELECT id, origin_id, public_key FROM users WHERE origin_id = $1
      `, [recordData.originId]);

      if (patientResult.rows.length === 0) {
        throw new Error('Patient not found');
      }

      const patient = patientResult.rows[0];

      // Prepare record data
      const medicalRecord = {
        type: recordData.recordType,
        data: recordData.payload,
        recordDate: recordData.recordDate || new Date().toISOString().split('T')[0]
      };

      // Sign the record
      const recordPayload = JSON.stringify({
        originId: recordData.originId,
        recordType: recordData.recordType,
        payload: recordData.payload,
        timestamp: new Date().toISOString()
      });

      // Note: In production, hospital signs with their private key
      // For now, we verify they have a valid key
      const signature = recordData.signature || 'unsigned';

      // Create record
      const newRecord = await this.recordService.createRecord(
        patient.id,
        medicalRecord,
        patient.public_key,
        {
          sourceId: hospital.id,
          sourceType: 'hospital',
          signature,
          trustScore: hospital.trustScore,
          verified: true
        }
      );

      // Update hospital metrics
      await db.query(`
        UPDATE sources
        SET total_entries = total_entries + 1
        WHERE id = $1
      `, [hospital.id]);

      logger.info(`Hospital record submitted: ${newRecord.id} by ${hospital.sourceCode}`);

      return {
        success: true,
        recordId: newRecord.id,
        originId: recordData.originId,
        hospitalId: hospital.id,
        hospitalName: hospital.name,
        sequenceNumber: newRecord.sequenceNumber,
        integrityHash: newRecord.integrityHash,
        submittedAt: newRecord.createdAt
      };

    } catch (error) {
      logger.error('Failed to submit hospital record:', error);
      throw error;
    }
  }

  /**
   * Get hospital by ID
   */
  async getHospital(hospitalId) {
    try {
      const result = await db.query(`
        SELECT 
          id, source_code, name, name_local, description,
          country_code, region, city, address,
          license_number, specialties, phone, email, website,
          trust_score, verification_status, status,
          total_entries, disputed_entries, corrected_entries,
          created_at
        FROM sources
        WHERE id = $1 AND source_type = 'hospital'
      `, [hospitalId]);

      if (result.rows.length === 0) {
        return null;
      }

      const row = result.rows[0];

      return {
        id: row.id,
        sourceCode: row.source_code,
        name: row.name,
        nameLocal: row.name_local,
        description: row.description,
        countryCode: row.country_code,
        region: row.region,
        city: row.city,
        address: row.address,
        licenseNumber: row.license_number,
        specialties: row.specialties,
        contact: {
          phone: row.phone,
          email: row.email,
          website: row.website
        },
        trustScore: row.trust_score,
        verificationStatus: row.verification_status,
        status: row.status,
        metrics: {
          totalEntries: row.total_entries,
          disputedEntries: row.disputed_entries,
          correctedEntries: row.corrected_entries
        },
        createdAt: row.created_at
      };

    } catch (error) {
      logger.error('Failed to get hospital:', error);
      throw error;
    }
  }

  /**
   * List hospitals
   */
  async listHospitals(options = {}) {
    try {
      const { country, verifiedOnly = true, limit = 50, offset = 0 } = options;

      let query = `
        SELECT 
          id, source_code, name, country_code, city, region,
          trust_score, verification_status, specialties, created_at
        FROM sources
        WHERE source_type = 'hospital'
      `;

      const params = [];

      if (verifiedOnly) {
        query += ` AND verification_status = 'verified'`;
      }

      if (country) {
        params.push(country);
        query += ` AND country_code = $${params.length}`;
      }

      query += ` ORDER BY trust_score DESC, created_at DESC`;
      
      params.push(limit);
      query += ` LIMIT $${params.length}`;
      
      params.push(offset);
      query += ` OFFSET $${params.length}`;

      const result = await db.query(query, params);

      return result.rows.map(row => ({
        id: row.id,
        sourceCode: row.source_code,
        name: row.name,
        countryCode: row.country_code,
        city: row.city,
        region: row.region,
        trustScore: row.trust_score,
        verificationStatus: row.verification_status,
        specialties: row.specialties,
        createdAt: row.created_at
      }));

    } catch (error) {
      logger.error('Failed to list hospitals:', error);
      throw error;
    }
  }

  /**
   * Register doctor at hospital
   */
  async registerDoctor(hospitalId, doctorData) {
    try {
      // Verify hospital exists
      const hospital = await this.getHospital(hospitalId);
      if (!hospital) {
        throw new Error('Hospital not found');
      }

      const doctorCode = doctorData.doctorCode || 
        this.generateSourceCode('DOC', hospital.countryCode);

      const result = await db.query(`
        INSERT INTO source_doctors (
          source_id, doctor_code, first_name, last_name,
          license_number, license_country, specialty, is_active, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
        RETURNING *
      `, [
        hospitalId,
        doctorCode,
        doctorData.firstName,
        doctorData.lastName,
        doctorData.licenseNumber,
        doctorData.licenseCountry || hospital.countryCode,
        doctorData.specialty,
        true
      ]);

      logger.info(`Doctor registered: ${doctorCode} at ${hospital.sourceCode}`);

      return {
        id: result.rows[0].id,
        doctorCode: result.rows[0].doctor_code,
        name: `${doctorData.firstName} ${doctorData.lastName}`,
        hospital: hospital.name
      };

    } catch (error) {
      logger.error('Failed to register doctor:', error);
      throw error;
    }
  }

  /**
   * Get doctors at hospital
   */
  async getHospitalDoctors(hospitalId) {
    try {
      const result = await db.query(`
        SELECT 
          id, doctor_code, first_name, last_name,
          license_number, specialty, is_active
        FROM source_doctors
        WHERE source_id = $1 AND is_active = true
        ORDER BY last_name, first_name
      `, [hospitalId]);

      return result.rows.map(row => ({
        id: row.id,
        doctorCode: row.doctor_code,
        name: `${row.first_name} ${row.last_name}`,
        licenseNumber: row.license_number,
        specialty: row.specialty,
        isActive: row.is_active
      }));

    } catch (error) {
      logger.error('Failed to get hospital doctors:', error);
      throw error;
    }
  }

  /**
   * Get hospital trust score
   */
  async getTrustScore(hospitalId) {
    try {
      const result = await db.query(`
        SELECT trust_score, verification_status FROM sources WHERE id = $1
      `, [hospitalId]);

      if (result.rows.length === 0) {
        return null;
      }

      return {
        score: result.rows[0].trust_score,
        status: result.rows[0].verification_status
      };

    } catch (error) {
      logger.error('Failed to get trust score:', error);
      throw error;
    }
  }

  /**
   * Update trust score based on outcomes
   */
  async updateTrustScore(hospitalId, outcome) {
    try {
      let adjustment = 0;

      switch (outcome) {
        case 'patient_confirmed':
          adjustment = 2;
          break;
        case 'patient_disputed':
          adjustment = -5;
          break;
        case 'record_corrected':
          adjustment = -3;
          break;
        case 'violation':
          adjustment = -20;
          break;
        default:
          adjustment = 0;
      }

      const result = await db.query(`
        UPDATE sources
        SET trust_score = GREATEST(0, LEAST(100, trust_score + $2))
        WHERE id = $1
        RETURNING trust_score
      `, [hospitalId, adjustment]);

      if (result.rows.length === 0) {
        return null;
      }

      return {
        hospitalId,
        newScore: result.rows[0].trust_score,
        adjustment
      };

    } catch (error) {
      logger.error('Failed to update trust score:', error);
      throw error;
    }
  }

  // ============================================
  // UTILITY METHODS
  // ============================================

  generateApiKey() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let key = 'origin_';
    for (let i = 0; i < 48; i++) {
      key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return key;
  }

  hashApiKey(apiKey) {
    const crypto = require('crypto');
    return crypto.createHash('sha256').update(apiKey).digest('hex');
  }

  generateSourceCode(prefix, countryCode) {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${prefix}-${countryCode}-${timestamp}-${random}`;
  }
}

module.exports = {
  HospitalService
};
