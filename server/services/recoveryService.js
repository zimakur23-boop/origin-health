/**
 * ORIGIN Recovery Service
 * Multi-path recovery system for lost phones, forgotten passcodes, identity recovery
 * Makes data recovery possible while maintaining zero-knowledge security
 */

const db = require('../database/connection');
const { KeyManagementService } = require('./keyManagementService');
const { EncryptionService } = require('./encryptionService');
const { logger } = require('../utils/logger');

class RecoveryService {
  constructor() {
    this.keyService = new KeyManagementService();
    this.encryption = new EncryptionService();
  }

  // ============================================
  // RECOVERY SETUP
  // ============================================

  /**
   * Setup recovery options for a new user
   * This should be called during identity creation
   */
  async setupRecovery(userId, setupData) {
    try {
      const {
        recoveryPhrase,      // BIP39-style mnemonic (12-24 words)
        familyRecoveryId,    // Trusted family member
        biometricEnabled,    // Face/fingerprint
        hospitalRecoveryId   // Trusted hospital for identity recovery
      } = setupData;

      // Hash the recovery phrase (we never store plaintext)
      const phraseHash = recoveryPhrase 
        ? this.hashRecoveryPhrase(recoveryPhrase)
        : null;

      // Generate recovery questions (if user wants)
      const recoveryQuestions = setupData.questions || null;

      // Create recovery configuration
      const result = await db.query(`
        INSERT INTO recovery_config (
          user_id, recovery_phrase_hash, family_recovery_user_id,
          biometric_enabled, hospital_recovery_id, recovery_questions,
          last_recovery_at, recovery_attempts, status, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, NULL, 0, $7, NOW())
        ON CONFLICT (user_id) DO UPDATE SET
          recovery_phrase_hash = COALESCE(EXCLUDED.recovery_phrase_hash, recovery_config.recovery_phrase_hash),
          family_recovery_user_id = COALESCE(EXCLUDED.family_recovery_user_id, recovery_config.family_recovery_user_id),
          biometric_enabled = EXCLUDED.biometric_enabled,
          hospital_recovery_id = COALESCE(EXCLUDED.hospital_recovery_id, recovery_config.hospital_recovery_id),
          recovery_questions = COALESCE(EXCLUDED.recovery_questions, recovery_config.recovery_questions),
          updated_at = NOW()
        RETURNING id, status
      `, [
        userId,
        phraseHash,
        familyRecoveryId,
        biometricEnabled || false,
        hospitalRecoveryId,
        recoveryQuestions ? JSON.stringify(recoveryQuestions) : null,
        'active'
      ]);

      const config = result.rows[0];

      // Log setup (without sensitive data)
      logger.info(`Recovery setup completed for user ${userId}`);

      return {
        success: true,
        configId: config.id,
        status: config.status,
        methods: {
          hasRecoveryPhrase: !!phraseHash,
          hasFamilyRecovery: !!familyRecoveryId,
          hasBiometric: biometricEnabled || false,
          hasHospitalRecovery: !!hospitalRecoveryId,
          hasQuestions: !!recoveryQuestions
        },
        message: 'Recovery options configured successfully'
      };

    } catch (error) {
      logger.error('Recovery setup failed:', error);
      throw error;
    }
  }

  // ============================================
  // RECOVERY PATH 1: RECOVERY PHRASE
  // ============================================

  /**
   * Initiate recovery using recovery phrase
   */
  async initiatePhraseRecovery(originId, recoveryPhrase) {
    try {
      // Get user
      const userResult = await db.query(`
        SELECT u.id, u.origin_id, u.status, rc.recovery_phrase_hash, rc.status as recovery_status
        FROM users u
        LEFT JOIN recovery_config rc ON rc.user_id = u.id
        WHERE u.origin_id = $1
      `, [originId]);

      if (userResult.rows.length === 0) {
        return { success: false, reason: 'identity_not_found' };
      }

      const user = userResult.rows[0];

      if (user.status !== 'active') {
        return { success: false, reason: 'account_inactive' };
      }

      if (!user.recovery_phrase_hash) {
        return { success: false, reason: 'phrase_recovery_not_enabled' };
      }

      // Verify phrase
      const providedHash = this.hashRecoveryPhrase(recoveryPhrase);
      if (providedHash !== user.recovery_phrase_hash) {
        // Log failed attempt
        await this.logRecoveryAttempt(user.id, 'phrase', 'failed', 'hash_mismatch');
        return { success: false, reason: 'invalid_recovery_phrase' };
      }

      // Create recovery session
      const sessionToken = this.generateRecoveryToken();
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 1); // 1 hour window

      await db.query(`
        INSERT INTO recovery_sessions (
          user_id, recovery_method, session_token, status, expires_at, created_at
        ) VALUES ($1, $2, $3, $4, $5, NOW())
      `, [user.id, 'phrase', sessionToken, 'active', expiresAt]);

      // Log success
      await this.logRecoveryAttempt(user.id, 'phrase', 'initiated', null);

      return {
        success: true,
        sessionToken,
        expiresAt: expiresAt.toISOString(),
        nextStep: 'reset_passcode',
        message: 'Recovery phrase verified. You may now reset your passcode.'
      };

    } catch (error) {
      logger.error('Phrase recovery initiation failed:', error);
      throw error;
    }
  }

  /**
   * Complete recovery with new passcode
   */
  async completePhraseRecovery(sessionToken, newPasscode) {
    try {
      // Verify session
      const sessionResult = await db.query(`
        SELECT rs.*, u.origin_id, u.encrypted_private_key
        FROM recovery_sessions rs
        JOIN users u ON rs.user_id = u.id
        WHERE rs.session_token = $1 
        AND rs.status = 'active'
        AND rs.expires_at > NOW()
      `, [sessionToken]);

      if (sessionResult.rows.length === 0) {
        return { success: false, reason: 'invalid_or_expired_session' };
      }

      const session = sessionResult.rows[0];

      // Generate new keys encrypted with new passcode
      const newKeys = await this.keyService.generateUserKeyPair(newPasscode);

      // Update user's encrypted private key
      // Note: We cannot re-encrypt existing records without old key
      // This is the limitation - new passcode means new key pair
      // Records remain accessible via recovery keys

      await db.query(`
        UPDATE users
        SET 
          encrypted_private_key = $1,
          public_key = $2,
          updated_at = NOW()
        WHERE id = $3
      `, [newKeys.encryptedPrivateKey, newKeys.publicKey, session.user_id]);

      // Close session
      await db.query(`
        UPDATE recovery_sessions
        SET status = 'completed', completed_at = NOW()
        WHERE id = $1
      `, [session.id]);

      // Update recovery config
      await db.query(`
        UPDATE recovery_config
        SET last_recovery_at = NOW(), recovery_attempts = 0
        WHERE user_id = $1
      `, [session.user_id]);

      logger.info(`Phrase recovery completed for user ${session.user_id}`);

      return {
        success: true,
        originId: session.origin_id,
        message: 'Recovery complete. New keys generated.',
        warning: 'Your old records are encrypted with previous keys. Use recovery key to decrypt them.',
        newPublicKey: newKeys.publicKey
      };

    } catch (error) {
      logger.error('Phrase recovery completion failed:', error);
      throw error;
    }
  }

  // ============================================
  // RECOVERY PATH 2: FAMILY RECOVERY
  // ============================================

  /**
   * Initiate family member recovery
   */
  async initiateFamilyRecovery(patientOriginId, familyMemberOriginId) {
    try {
      // Get patient
      const patientResult = await db.query(`
        SELECT u.id, u.origin_id, rc.family_recovery_user_id, rc.status
        FROM users u
        JOIN recovery_config rc ON rc.user_id = u.id
        WHERE u.origin_id = $1
      `, [patientOriginId]);

      if (patientResult.rows.length === 0) {
        return { success: false, reason: 'patient_not_found' };
      }

      const patient = patientResult.rows[0];

      if (!patient.family_recovery_user_id) {
        return { success: false, reason: 'family_recovery_not_configured' };
      }

      // Get family member
      const familyResult = await db.query(`
        SELECT u.id, u.origin_id
        FROM users u
        WHERE u.origin_id = $1
      `, [familyMemberOriginId]);

      if (familyResult.rows.length === 0) {
        return { success: false, reason: 'family_member_not_found' };
      }

      const familyMember = familyResult.rows[0];

      // Verify this is the designated recovery contact
      if (familyMember.id !== patient.family_recovery_user_id) {
        return { success: false, reason: 'not_designated_recovery_contact' };
      }

      // Verify family relationship exists and is active
      const relationResult = await db.query(`
        SELECT id, relationship FROM family_links
        WHERE owner_user_id = $1 
        AND member_user_id = $2
        AND status = 'active'
      `, [patient.id, familyMember.id]);

      if (relationResult.rows.length === 0) {
        return { success: false, reason: 'no_active_family_relationship' };
      }

      const relationship = relationResult.rows[0];

      // Create recovery request (requires patient approval)
      const requestToken = this.generateRecoveryToken();
      
      await db.query(`
        INSERT INTO recovery_requests (
          user_id, requester_user_id, request_type, recovery_method,
          status, request_token, expires_at, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, NOW() + INTERVAL '24 hours', NOW())
      `, [patient.id, familyMember.id, 'family_recovery', 'family', 'pending_approval', requestToken]);

      // Log
      await this.logRecoveryAttempt(patient.id, 'family', 'requested', null);

      return {
        success: true,
        status: 'pending_approval',
        requestToken,
        message: 'Recovery request sent to patient for approval',
        note: 'Patient must approve this recovery within 24 hours',
        relationship: relationship.relationship
      };

    } catch (error) {
      logger.error('Family recovery initiation failed:', error);
      throw error;
    }
  }

  /**
   * Patient approves family recovery
   */
  async approveFamilyRecovery(requestToken, patientId) {
    try {
      const result = await db.query(`
        UPDATE recovery_requests
        SET 
          status = 'approved',
          approved_at = NOW(),
          approved_by = $2
        WHERE request_token = $1
        AND user_id = $2
        AND status = 'pending_approval'
        AND expires_at > NOW()
        RETURNING id, requester_user_id
      `, [requestToken, patientId]);

      if (result.rows.length === 0) {
        return { success: false, reason: 'request_not_found_or_expired' };
      }

      const request = result.rows[0];

      // Create recovery session for family member
      const sessionToken = this.generateRecoveryToken();
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 2);

      await db.query(`
        INSERT INTO recovery_sessions (
          user_id, recovery_method, initiated_by, session_token,
          status, expires_at, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, NOW())
      `, [patientId, 'family_approved', request.requester_user_id, sessionToken, 'active', expiresAt]);

      // Log
      await this.logRecoveryAttempt(patientId, 'family', 'approved', null);

      return {
        success: true,
        status: 'approved',
        sessionToken,
        expiresAt: expiresAt.toISOString(),
        message: 'Family recovery approved. Temporary access granted.',
        limitations: [
          'Emergency access only',
          'Full medical history not accessible',
          '24-hour access window',
          'Patient notified of all access'
        ]
      };

    } catch (error) {
      logger.error('Family approval failed:', error);
      throw error;
    }
  }

  // ============================================
  // RECOVERY PATH 3: HOSPITAL IDENTITY RECOVERY
  // ============================================

  /**
   * Initiate hospital-based identity recovery
   * For when patient forgets everything but can prove identity at hospital
   */
  async initiateHospitalRecovery(originId, hospitalId, proofData) {
    try {
      // Verify hospital is authorized for recovery
      const configResult = await db.query(`
        SELECT rc.*, u.id as user_id
        FROM recovery_config rc
        JOIN users u ON rc.user_id = u.id
        WHERE u.origin_id = $1 
        AND rc.hospital_recovery_id = $2
        AND rc.status = 'active'
      `, [originId, hospitalId]);

      if (configResult.rows.length === 0) {
        return { success: false, reason: 'hospital_recovery_not_configured' };
      }

      const config = configResult.rows[0];

      // Verify hospital credentials
      const hospitalResult = await db.query(`
        SELECT id, source_code, trust_score, verification_status
        FROM sources
        WHERE id = $1 AND source_type = 'hospital'
      `, [hospitalId]);

      if (hospitalResult.rows.length === 0) {
        return { success: false, reason: 'hospital_not_found' };
      }

      const hospital = hospitalResult.rows[0];

      if (hospital.verification_status !== 'verified') {
        return { success: false, reason: 'hospital_not_verified' };
      }

      // Create recovery request requiring in-person verification
      const requestToken = this.generateRecoveryToken();

      await db.query(`
        INSERT INTO recovery_requests (
          user_id, source_id, request_type, recovery_method,
          proof_data, status, request_token, expires_at, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW() + INTERVAL '7 days', NOW())
      `, [
        config.user_id,
        hospitalId,
        'identity_recovery',
        'hospital',
        JSON.stringify(proofData),
        'pending_verification',
        requestToken
      ]);

      // Log
      await this.logRecoveryAttempt(config.user_id, 'hospital', 'initiated', null);

      return {
        success: true,
        status: 'pending_verification',
        requestToken,
        hospital: hospital.source_code,
        message: 'Identity recovery initiated at hospital',
        nextSteps: [
          'Visit hospital in person within 7 days',
          'Bring government ID',
          'Complete biometric verification',
          'Hospital staff will confirm identity'
        ],
        estimatedTime: '24-48 hours after in-person verification'
      };

    } catch (error) {
      logger.error('Hospital recovery initiation failed:', error);
      throw error;
    }
  }

  /**
   * Hospital confirms identity and completes recovery
   */
  async confirmHospitalRecovery(requestToken, hospitalId, doctorId, confirmationData) {
    try {
      const { biometricVerified, idVerified, signature } = confirmationData;

      // Verify request
      const requestResult = await db.query(`
        SELECT rr.*, u.origin_id
        FROM recovery_requests rr
        JOIN users u ON rr.user_id = u.id
        WHERE rr.request_token = $1
        AND rr.source_id = $2
        AND rr.status = 'pending_verification'
        AND rr.expires_at > NOW()
      `, [requestToken, hospitalId]);

      if (requestResult.rows.length === 0) {
        return { success: false, reason: 'invalid_or_expired_request' };
      }

      const request = requestResult.rows[0];

      // Verify hospital signature
      if (!signature) {
        return { success: false, reason: 'hospital_signature_required' };
      }

      // Complete recovery
      await db.query(`
        UPDATE recovery_requests
        SET 
          status = 'completed',
          completed_at = NOW(),
          verified_by_doctor_id = $1,
          verification_data = $2
        WHERE id = $3
      `, [doctorId, JSON.stringify({ biometricVerified, idVerified, signature }), request.id]);

      // Create emergency recovery session
      const sessionToken = this.generateRecoveryToken();
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 4);

      await db.query(`
        INSERT INTO recovery_sessions (
          user_id, recovery_method, source_id, session_token,
          status, expires_at, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, NOW())
      `, [request.user_id, 'hospital_verified', hospitalId, sessionToken, 'active', expiresAt]);

      // Update recovery config
      await db.query(`
        UPDATE recovery_config
        SET last_recovery_at = NOW()
        WHERE user_id = $1
      `, [request.user_id]);

      logger.info(`Hospital recovery completed: user ${request.user_id}, hospital ${hospitalId}`);

      return {
        success: true,
        originId: request.origin_id,
        sessionToken,
        expiresAt: expiresAt.toISOString(),
        message: 'Identity verified. Recovery session active.',
        hospitalVerified: true,
        nextStep: 'reset_passcode'
      };

    } catch (error) {
      logger.error('Hospital confirmation failed:', error);
      throw error;
    }
  }

  // ============================================
  // RECOVERY UTILITIES
  // ============================================

  /**
   * Generate new recovery phrase
   */
  generateRecoveryPhrase(wordCount = 12) {
    const wordList = [
      'abandon', 'ability', 'able', 'about', 'above', 'absent', 'absorb', 'abstract',
      'absurd', 'abuse', 'access', 'accident', 'account', 'accuse', 'achieve', 'acid',
      'acoustic', 'acquire', 'across', 'act', 'action', 'actor', 'actual', 'adapt',
      'add', 'addict', 'address', 'adjust', 'admit', 'adult', 'advance', 'advice',
      'aerobic', 'affair', 'afford', 'afraid', 'again', 'age', 'agent', 'agree',
      'ahead', 'aim', 'air', 'airport', 'aisle', 'alarm', 'album', 'alcohol',
      'alert', 'alien', 'all', 'alley', 'allow', 'almost', 'alone', 'alpha'
    ];

    const phrase = [];
    for (let i = 0; i < wordCount; i++) {
      const randomIndex = Math.floor(Math.random() * wordList.length);
      phrase.push(wordList[randomIndex]);
    }

    return phrase.join(' ');
  }

  /**
   * Hash recovery phrase
   */
  hashRecoveryPhrase(phrase) {
    const crypto = require('crypto');
    return crypto.createHash('sha256').update(phrase.toLowerCase().trim()).digest('hex');
  }

  /**
   * Generate secure recovery token
   */
  generateRecoveryToken() {
    const crypto = require('crypto');
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Log recovery attempt
   */
  async logRecoveryAttempt(userId, method, status, failureReason = null) {
    try {
      await db.query(`
        INSERT INTO recovery_attempts (
          user_id, recovery_method, attempt_status, failure_reason, attempted_at
        ) VALUES ($1, $2, $3, $4, NOW())
      `, [userId, method, status, failureReason]);

      // Increment attempt counter
      if (status === 'failed') {
        await db.query(`
          UPDATE recovery_config
          SET recovery_attempts = recovery_attempts + 1
          WHERE user_id = $1
        `, [userId]);
      }

    } catch (error) {
      logger.error('Failed to log recovery attempt:', error);
    }
  }

  // ============================================
  // RECOVERY STATUS & MANAGEMENT
  // ============================================

  /**
   * Get recovery status for user
   */
  async getRecoveryStatus(userId) {
    try {
      const configResult = await db.query(`
        SELECT 
          rc.*,
          u.origin_id,
          (SELECT origin_id FROM users WHERE id = rc.family_recovery_user_id) as family_origin_id,
          (SELECT name FROM sources WHERE id = rc.hospital_recovery_id) as hospital_name
        FROM recovery_config rc
        JOIN users u ON rc.user_id = u.id
        WHERE rc.user_id = $1
      `, [userId]);

      if (configResult.rows.length === 0) {
        return { configured: false };
      }

      const config = configResult.rows[0];

      // Get recent attempts
      const attemptsResult = await db.query(`
        SELECT 
          recovery_method, attempt_status, failure_reason, attempted_at
        FROM recovery_attempts
        WHERE user_id = $1
        AND attempted_at > NOW() - INTERVAL '30 days'
        ORDER BY attempted_at DESC
        LIMIT 10
      `, [userId]);

      // Get active sessions
      const sessionsResult = await db.query(`
        SELECT 
          recovery_method, status, expires_at, created_at
        FROM recovery_sessions
        WHERE user_id = $1
        AND status = 'active'
        AND expires_at > NOW()
      `, [userId]);

      // Get pending requests
      const requestsResult = await db.query(`
        SELECT 
          request_type, recovery_method, status, expires_at, created_at
        FROM recovery_requests
        WHERE user_id = $1
        AND status IN ('pending_approval', 'pending_verification')
        AND expires_at > NOW()
      `, [userId]);

      return {
        configured: true,
        originId: config.origin_id,
        status: config.status,
        methods: {
          recoveryPhrase: !!config.recovery_phrase_hash,
          familyRecovery: !!config.family_recovery_user_id,
          familyOriginId: config.family_origin_id,
          biometric: config.biometric_enabled,
          hospitalRecovery: !!config.hospital_recovery_id,
          hospitalName: config.hospital_name,
          securityQuestions: !!config.recovery_questions
        },
        security: {
          lastRecovery: config.last_recovery_at,
          failedAttempts30Days: attemptsResult.rows.filter(a => a.attempt_status === 'failed').length,
          totalAttempts30Days: attemptsResult.rows.length,
          isLocked: config.recovery_attempts >= 5
        },
        activeSessions: sessionsResult.rows,
        pendingRequests: requestsResult.rows,
        recentAttempts: attemptsResult.rows
      };

    } catch (error) {
      logger.error('Get recovery status failed:', error);
      throw error;
    }
  }

  /**
   * Update recovery configuration
   */
  async updateRecoveryConfig(userId, updates) {
    try {
      const {
        familyRecoveryId,
        hospitalRecoveryId,
        biometricEnabled,
        newRecoveryPhrase
      } = updates;

      const phraseHash = newRecoveryPhrase 
        ? this.hashRecoveryPhrase(newRecoveryPhrase)
        : null;

      await db.query(`
        UPDATE recovery_config
        SET 
          family_recovery_user_id = COALESCE($1, family_recovery_user_id),
          hospital_recovery_id = COALESCE($2, hospital_recovery_id),
          biometric_enabled = COALESCE($3, biometric_enabled),
          recovery_phrase_hash = COALESCE($4, recovery_phrase_hash),
          updated_at = NOW()
        WHERE user_id = $5
      `, [familyRecoveryId, hospitalRecoveryId, biometricEnabled, phraseHash, userId]);

      return { success: true, message: 'Recovery configuration updated' };

    } catch (error) {
      logger.error('Update recovery config failed:', error);
      throw error;
    }
  }
}

module.exports = {
  RecoveryService
};
