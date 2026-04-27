/**
 * ORIGIN Verification Service
 * Handles trust scoring, digital signature verification, and record authenticity
 * Makes records trustworthy enough for doctors to act on them
 */

const db = require('../database/connection');
const { EncryptionService } = require('./encryptionService');
const { logger } = require('../utils/logger');

class VerificationService {
  constructor() {
    this.encryption = new EncryptionService();
  }

  // ============================================
  // TRUST SCORING SYSTEM
  // ============================================

  /**
   * Calculate trust score for a record
   * Returns score 0-100 with reasoning
   */
  async calculateRecordTrustScore(recordId) {
    try {
      const result = await db.query(`
        SELECT 
          mr.id, mr.record_type, mr.source_id, mr.source_type,
          mr.source_signature, mr.verification_status, mr.status,
          mr.created_at, mr.dispute_status,
          s.source_type as source_category, s.trust_score as source_trust_score,
          s.verification_status as source_verification,
          sd.id as doctor_verified
        FROM medical_records mr
        LEFT JOIN sources s ON mr.source_id = s.id
        LEFT JOIN source_doctors sd ON sd.source_id = s.id AND sd.is_active = true
        WHERE mr.id = $1
      `, [recordId]);

      if (result.rows.length === 0) {
        return { score: 0, reason: 'record_not_found' };
      }

      const record = result.rows[0];
      let score = 0;
      const factors = [];

      // Factor 1: Source verification status (0-40 points)
      if (record.source_verification === 'verified') {
        score += 40;
        factors.push({ factor: 'source_verified', points: 40, max: 40 });
      } else if (record.source_verification === 'pending') {
        score += 20;
        factors.push({ factor: 'source_pending', points: 20, max: 40 });
      } else {
        factors.push({ factor: 'source_unverified', points: 0, max: 40 });
      }

      // Factor 2: Digital signature present (0-20 points)
      if (record.source_signature && record.source_signature !== 'unsigned') {
        score += 20;
        factors.push({ factor: 'signature_present', points: 20, max: 20 });
      } else {
        factors.push({ factor: 'no_signature', points: 0, max: 20 });
      }

      // Factor 3: Source trust score (0-15 points)
      if (record.source_trust_score) {
        const sourcePoints = Math.round((record.source_trust_score / 100) * 15);
        score += sourcePoints;
        factors.push({ factor: 'source_reputation', points: sourcePoints, max: 15, raw: record.source_trust_score });
      } else {
        factors.push({ factor: 'unknown_source', points: 0, max: 15 });
      }

      // Factor 4: Doctor verification (0-15 points)
      if (record.doctor_verified) {
        score += 15;
        factors.push({ factor: 'doctor_verified', points: 15, max: 15 });
      } else {
        factors.push({ factor: 'no_doctor_verification', points: 0, max: 15 });
      }

      // Factor 5: No disputes (0-10 points)
      if (!record.dispute_status || record.dispute_status === 'none') {
        score += 10;
        factors.push({ factor: 'no_disputes', points: 10, max: 10 });
      } else {
        factors.push({ factor: 'has_dispute', points: 0, max: 10, status: record.dispute_status });
      }

      // Determine trust level
      let trustLevel;
      if (score >= 80) trustLevel = 'highly_trusted';
      else if (score >= 60) trustLevel = 'trusted';
      else if (score >= 40) trustLevel = 'moderate';
      else if (score >= 20) trustLevel = 'low';
      else trustLevel = 'unverified';

      return {
        recordId,
        score,
        maxScore: 100,
        trustLevel,
        factors,
        source: {
          id: record.source_id,
          type: record.source_type,
          verification: record.source_verification,
          trustScore: record.source_trust_score
        },
        isClinicallyTrusted: score >= 60,
        recommendation: this.getTrustRecommendation(score, trustLevel)
      };

    } catch (error) {
      logger.error('Failed to calculate trust score:', error);
      throw error;
    }
  }

  getTrustRecommendation(score, level) {
    const recommendations = {
      highly_trusted: 'Clinically actionable. This record meets standards for medical decision-making.',
      trusted: 'Generally reliable. Verify critical details if treatment depends on it.',
      moderate: 'Use with caution. Cross-reference with patient history.',
      low: 'Insufficient verification. Treat as patient-reported information only.',
      unverified: 'Not verified. Do not rely on this for clinical decisions.'
    };
    return recommendations[level] || recommendations.unverified;
  }

  /**
   * Verify a hospital's digital signature
   */
  async verifyHospitalSignature(recordId, signature, payload) {
    try {
      // Get record and hospital public key
      const result = await db.query(`
        SELECT 
          mr.id, mr.source_id, s.public_key, s.source_code
        FROM medical_records mr
        JOIN sources s ON mr.source_id = s.id
        WHERE mr.id = $1
      `, [recordId]);

      if (result.rows.length === 0) {
        return { valid: false, reason: 'record_not_found' };
      }

      const { public_key, source_code } = result.rows[0];

      if (!public_key) {
        return { valid: false, reason: 'no_public_key' };
      }

      // In production: Use RSA signature verification
      // For now: Simulate verification (in production use crypto.verify)
      const isValid = this.verifyRSASignature(payload, signature, public_key);

      if (isValid) {
        // Update record verification status
        await db.query(`
          UPDATE medical_records
          SET verification_status = 'verified', verified_at = NOW()
          WHERE id = $1
        `, [recordId]);

        logger.info(`Signature verified for record ${recordId} from ${source_code}`);

        return {
          valid: true,
          source: source_code,
          verifiedAt: new Date().toISOString(),
          algorithm: 'RSA-SHA256'
        };
      }

      return {
        valid: false,
        reason: 'signature_mismatch',
        source: source_code
      };

    } catch (error) {
      logger.error('Signature verification failed:', error);
      return { valid: false, reason: 'verification_error' };
    }
  }

  /**
   * RSA signature verification (production implementation)
   */
  verifyRSASignature(payload, signature, publicKey) {
    try {
      const crypto = require('crypto');
      
      // Create verifier
      const verifier = crypto.createVerify('SHA256');
      verifier.update(payload);
      verifier.end();

      // Verify
      return verifier.verify(publicKey, signature, 'base64');
    } catch (error) {
      logger.error('RSA verification error:', error);
      return false;
    }
  }

  // ============================================
  // VERIFICATION WORKFLOWS
  // ============================================

  /**
   * Request verification from hospital
   */
  async requestVerification(recordId, userId) {
    try {
      // Get record
      const recordResult = await db.query(`
        SELECT mr.*, u.email, u.phone
        FROM medical_records mr
        JOIN users u ON mr.user_id = u.id
        WHERE mr.id = $1 AND mr.user_id = $2
      `, [recordId, userId]);

      if (recordResult.rows.length === 0) {
        throw new Error('Record not found');
      }

      const record = recordResult.rows[0];

      // Create verification request
      const requestResult = await db.query(`
        INSERT INTO verification_requests (
          record_id, user_id, source_id, status, request_type, created_at
        ) VALUES ($1, $2, $3, $4, $5, NOW())
        RETURNING id
      `, [recordId, userId, record.source_id, 'pending', 'patient_request']);

      const requestId = requestResult.rows[0].id;

      // Log the request
      logger.info(`Verification requested: ${requestId} for record ${recordId}`);

      return {
        requestId,
        status: 'pending',
        message: 'Verification request sent to source institution',
        estimatedTime: '24-48 hours'
      };

    } catch (error) {
      logger.error('Verification request failed:', error);
      throw error;
    }
  }

  /**
   * Hospital confirms/verifies a record
   */
  async confirmRecordByHospital(recordId, hospitalId, doctorId, confirmationData) {
    try {
      // Sign the record
      const payload = JSON.stringify({
        recordId,
        hospitalId,
        doctorId,
        timestamp: new Date().toISOString(),
        action: 'confirm'
      });

      // In production: Hospital signs with their private key
      const signature = confirmationData.signature || 'hospital-signed-placeholder';

      // Update record
      await db.query(`
        UPDATE medical_records
        SET 
          verification_status = 'verified',
          verified_at = NOW(),
          source_signature = $1,
          verified_by_doctor_id = $2,
          trust_score = LEAST(100, trust_score + 20)
        WHERE id = $3 AND source_id = $4
      `, [signature, doctorId, recordId, hospitalId]);

      // Update source metrics
      await db.query(`
        UPDATE sources
        SET total_verified_records = total_verified_records + 1
        WHERE id = $1
      `, [hospitalId]);

      // Complete any pending verification requests
      await db.query(`
        UPDATE verification_requests
        SET status = 'completed', completed_at = NOW()
        WHERE record_id = $1 AND status = 'pending'
      `, [recordId]);

      logger.info(`Record ${recordId} verified by hospital ${hospitalId}`);

      return {
        success: true,
        recordId,
        verificationStatus: 'verified',
        verifiedAt: new Date().toISOString()
      };

    } catch (error) {
      logger.error('Hospital confirmation failed:', error);
      throw error;
    }
  }

  /**
   * Batch verify multiple records
   */
  async batchVerify(recordIds) {
    const results = [];
    
    for (const recordId of recordIds) {
      try {
        const score = await this.calculateRecordTrustScore(recordId);
        results.push({
          recordId,
          status: 'success',
          ...score
        });
      } catch (error) {
        results.push({
          recordId,
          status: 'error',
          error: error.message
        });
      }
    }

    const trusted = results.filter(r => r.isClinicallyTrusted).length;
    const total = results.length;

    return {
      total,
      trusted,
      untrusted: total - trusted,
      results,
      summary: `${trusted}/${total} records are clinically trusted`
    };
  }

  // ============================================
  // SOURCE VERIFICATION
  // ============================================

  /**
   * Verify a hospital's credentials
   */
  async verifyHospitalCredentials(hospitalId, verificationData) {
    try {
      const {
        licenseVerified,
        accreditationVerified,
        inspectionPassed,
        verifiedBy
      } = verificationData;

      // Calculate verification level
      let verificationLevel = 'basic';
      let trustScore = 50;

      if (licenseVerified && accreditationVerified && inspectionPassed) {
        verificationLevel = 'full';
        trustScore = 90;
      } else if (licenseVerified && accreditationVerified) {
        verificationLevel = 'standard';
        trustScore = 75;
      } else if (licenseVerified) {
        verificationLevel = 'licensed';
        trustScore = 60;
      }

      // Update source
      await db.query(`
        UPDATE sources
        SET 
          verification_status = 'verified',
          trust_score = $1,
          base_trust_score = $1,
          verification_level = $2,
          verified_at = NOW(),
          verified_by = $3,
          license_verified = $4,
          accreditation_verified = $5
        WHERE id = $6
      `, [trustScore, verificationLevel, verifiedBy, licenseVerified, accreditationVerified, hospitalId]);

      logger.info(`Hospital ${hospitalId} verified at level: ${verificationLevel}`);

      return {
        hospitalId,
        verificationLevel,
        trustScore,
        status: 'verified'
      };

    } catch (error) {
      logger.error('Hospital verification failed:', error);
      throw error;
    }
  }

  /**
   * Get verification status summary for a user
   */
  async getUserVerificationSummary(userId) {
    try {
      const result = await db.query(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN verification_status = 'verified' THEN 1 END) as verified,
          COUNT(CASE WHEN verification_status = 'pending' THEN 1 END) as pending,
          COUNT(CASE WHEN verification_status = 'unverified' THEN 1 END) as unverified,
          AVG(trust_score) as avg_trust_score
        FROM medical_records
        WHERE user_id = $1 AND status = 'active'
      `, [userId]);

      const stats = result.rows[0];

      // Get verification requests
      const requestsResult = await db.query(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed
        FROM verification_requests
        WHERE user_id = $1
      `, [userId]);

      const requests = requestsResult.rows[0];

      return {
        totalRecords: parseInt(stats.total),
        verifiedRecords: parseInt(stats.verified),
        pendingVerification: parseInt(stats.pending),
        unverifiedRecords: parseInt(stats.unverified),
        averageTrustScore: Math.round(stats.avg_trust_score || 0),
        clinicalTrustRate: stats.total > 0 
          ? Math.round((parseInt(stats.verified) / parseInt(stats.total)) * 100)
          : 0,
        verificationRequests: {
          total: parseInt(requests.total),
          pending: parseInt(requests.pending),
          completed: parseInt(requests.completed)
        }
      };

    } catch (error) {
      logger.error('Get verification summary failed:', error);
      throw error;
    }
  }

  // ============================================
  // CONFLICT DETECTION
  // ============================================

  /**
   * Detect conflicting information in user's records
   */
  async detectMedicalConflicts(userId) {
    try {
      const conflicts = [];

      // Get all active records
      const records = await db.query(`
        SELECT 
          mr.id, mr.record_type, mr.encrypted_data, mr.data_hash,
          mr.source_id, s.name as source_name, s.trust_score,
          mr.created_at
        FROM medical_records mr
        LEFT JOIN sources s ON mr.source_id = s.id
        WHERE mr.user_id = $1 
        AND mr.status = 'active'
        ORDER BY mr.created_at DESC
      `, [userId]);

      // Check for multiple diagnoses from different sources
      // (In production: decrypt and extract conditions)
      // For now: check temporal conflicts

      // Check for duplicate medications
      const medications = records.rows.filter(r => r.record_type === 'prescription');
      if (medications.length > 1) {
        const sources = [...new Set(medications.map(m => m.source_id))];
        if (sources.length > 1) {
          conflicts.push({
            type: 'multiple_medication_sources',
            severity: 'medium',
            message: 'Prescriptions from multiple sources detected',
            recommendation: 'Review for potential drug interactions',
            records: medications.slice(0, 5).map(m => ({
              id: m.id,
              source: m.source_name,
              date: m.created_at
            }))
          });
        }
      }

      // Check for conflicting allergies
      const allergies = records.rows.filter(r => r.record_type === 'allergy');
      if (allergies.length >= 2) {
        const highTrust = allergies.filter(a => (a.trust_score || 0) >= 70);
        const lowTrust = allergies.filter(a => (a.trust_score || 0) < 70);
        
        if (highTrust.length > 0 && lowTrust.length > 0) {
          conflicts.push({
            type: 'allergy_verification_gap',
            severity: 'high',
            message: 'Some allergy records are from unverified sources',
            recommendation: 'Verify all allergies with primary care physician',
            trustedCount: highTrust.length,
            untrustedCount: lowTrust.length
          });
        }
      }

      // Check for outdated diagnoses
      const diagnoses = records.rows.filter(r => r.record_type === 'diagnosis');
      if (diagnoses.length > 0) {
        const oldDiagnoses = diagnoses.filter(d => {
          const age = new Date() - new Date(d.created_at);
          return age > 365 * 24 * 60 * 60 * 1000; // > 1 year
        });

        if (oldDiagnoses.length > 0) {
          conflicts.push({
            type: 'outdated_diagnoses',
            severity: 'low',
            message: `${oldDiagnoses.length} diagnoses are over 1 year old`,
            recommendation: 'Verify current status of chronic conditions',
            count: oldDiagnoses.length
          });
        }
      }

      return {
        userId,
        conflictCount: conflicts.length,
        hasCriticalConflicts: conflicts.some(c => c.severity === 'high'),
        conflicts,
        checkedAt: new Date().toISOString()
      };

    } catch (error) {
      logger.error('Conflict detection failed:', error);
      throw error;
    }
  }

  // ============================================
  // VERIFICATION METRICS
  // ============================================

  /**
   * Get system-wide verification metrics
   */
  async getSystemVerificationMetrics() {
    try {
      const result = await db.query(`
        SELECT 
          COUNT(*) as total_records,
          COUNT(CASE WHEN verification_status = 'verified' THEN 1 END) as verified_records,
          COUNT(CASE WHEN source_type = 'hospital' THEN 1 END) as hospital_records,
          COUNT(CASE WHEN source_type = 'patient' THEN 1 END) as patient_records,
          AVG(trust_score) as avg_trust_score,
          COUNT(DISTINCT source_id) as unique_sources
        FROM medical_records
        WHERE status = 'active'
      `);

      const stats = result.rows[0];

      // Get source breakdown
      const sourcesResult = await db.query(`
        SELECT 
          source_type,
          COUNT(*) as count,
          AVG(trust_score) as avg_score
        FROM medical_records
        WHERE status = 'active'
        GROUP BY source_type
      `);

      return {
        overview: {
          totalRecords: parseInt(stats.total_records),
          verifiedRecords: parseInt(stats.verified_records),
          verificationRate: stats.total_records > 0 
            ? Math.round((parseInt(stats.verified_records) / parseInt(stats.total_records)) * 100)
            : 0,
          averageTrustScore: Math.round(stats.avg_trust_score || 0),
          uniqueSources: parseInt(stats.unique_sources)
        },
        bySource: sourcesResult.rows.map(s => ({
          type: s.source_type,
          count: parseInt(s.count),
          averageTrust: Math.round(s.avg_score || 0)
        })),
        generatedAt: new Date().toISOString()
      };

    } catch (error) {
      logger.error('Get metrics failed:', error);
      throw error;
    }
  }
}

module.exports = {
  VerificationService
};
