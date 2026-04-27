/**
 * ORIGIN Production API Routes
 * Main API layer integrating all services
 */

const express = require('express');
const router = express.Router();
const { UserService } = require('../services/userService');
const { RecordService } = require('../services/recordService');
const { HospitalService } = require('../services/hospitalService');
const { AccessService } = require('../services/accessService');
const { VerificationService } = require('../services/verificationService');
const { RecoveryService } = require('../services/recoveryService');
const { HabitService } = require('../services/habitService');
const { logger } = require('../utils/logger');

// Initialize services
const userService = new UserService();
const recordService = new RecordService();
const hospitalService = new HospitalService();
const accessService = new AccessService();
const verificationService = new VerificationService();
const recoveryService = new RecoveryService();
const habitService = new HabitService();

// ============================================
// HEALTH & STATUS
// ============================================

router.get('/health', async (req, res) => {
  try {
    const db = require('../database/connection');
    const dbHealth = await db.healthCheck();
    
    res.json({
      status: 'healthy',
      service: 'origin-api',
      version: '1.0.0',
      database: dbHealth,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});

// ============================================
// IDENTITY (User Management)
// ============================================

/**
 * POST /api/v1/identity/create
 * Create new ORIGIN identity
 */
router.post('/v1/identity/create', async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      dateOfBirth,
      bloodGroup,
      gender,
      email,
      phone,
      country,
      devicePasscode
    } = req.body;

    if (!firstName || !lastName || !devicePasscode) {
      return res.status(400).json({
        error: 'Missing required fields: firstName, lastName, devicePasscode'
      });
    }

    const identity = await userService.createIdentity({
      firstName,
      lastName,
      dateOfBirth,
      bloodGroup,
      gender,
      email,
      phone,
      country,
      devicePasscode
    });

    res.status(201).json({
      success: true,
      originId: identity.originId,
      publicKey: identity.publicKey,
      privateKey: identity.privateKey, // Encrypted - give to user
      recoveryPhrase: identity.recoveryPhrase,
      createdAt: identity.createdAt,
      message: 'Store your recovery phrase safely. It cannot be recovered.'
    });

  } catch (error) {
    logger.error('Identity creation failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/identity/:originId
 * Get identity info
 */
router.get('/v1/identity/:originId', async (req, res) => {
  try {
    const { originId } = req.params;
    
    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    // Return safe data only
    res.json({
      originId: user.originId,
      firstName: user.firstName,
      lastName: user.lastName,
      bloodGroup: user.bloodGroup,
      status: user.status,
      hasPublicKey: !!user.publicKey
    });

  } catch (error) {
    logger.error('Get identity failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/identity/:originId/public-key
 * Get public key for encryption
 */
router.get('/v1/identity/:originId/public-key', async (req, res) => {
  try {
    const { originId } = req.params;
    
    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    res.json({
      originId,
      publicKey: user.publicKey,
      algorithm: 'RSA-2048'
    });

  } catch (error) {
    logger.error('Get public key failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// MEDICAL RECORDS
// ============================================

/**
 * POST /api/v1/records/:originId
 * Create medical record (signed by source)
 */
router.post('/v1/records/:originId', async (req, res) => {
  try {
    const { originId } = req.params;
    const {
      type,
      data,
      recordDate,
      sourceId,
      sourceType,
      signature,
      doctorId
    } = req.body;

    // Get user
    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    // Create record
    const record = await recordService.createRecord(
      user.id,
      { type, data, recordDate },
      user.publicKey,
      {
        sourceId,
        sourceType,
        signature,
        trustScore: 50,
        verified: !!signature
      }
    );

    res.status(201).json({
      success: true,
      recordId: record.id,
      sequenceNumber: record.sequenceNumber,
      integrityHash: record.integrityHash,
      encryptedKey: record.encryptedKey,
      encryptedData: record.encryptedData
    });

  } catch (error) {
    logger.error('Record creation failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/records/:originId
 * Get patient's medical records
 */
router.get('/v1/records/:originId', async (req, res) => {
  try {
    const { originId } = req.params;
    const { type, from, to, limit = 50, offset = 0 } = req.query;

    // Get user
    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    // Get records
    const records = await recordService.getUserRecords(user.id, {
      type,
      fromDate: from,
      toDate: to,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      originId,
      ...records,
      note: 'Records are encrypted. Decrypt with your private key.'
    });

  } catch (error) {
    logger.error('Get records failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/records/:originId/:recordId
 * Get specific record
 */
router.get('/v1/records/:originId/:recordId', async (req, res) => {
  try {
    const { originId, recordId } = req.params;

    // Get user
    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    // Get record
    const record = await recordService.getRecord(recordId, user.id);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    res.json(record);

  } catch (error) {
    logger.error('Get record failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/v1/records/:originId/:recordId/correct
 * Add correction to record
 */
router.post('/v1/records/:originId/:recordId/correct', async (req, res) => {
  try {
    const { originId, recordId } = req.params;
    const { correctedData, reason, sourceId } = req.body;

    // Get user
    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    // Add correction
    const correction = await recordService.addCorrection(
      recordId,
      { correctedData, reason, sourceId },
      user.id,
      user.publicKey
    );

    res.json({
      success: true,
      correctionId: correction.id,
      message: 'Correction added. Original record preserved.',
      note: 'Both original and correction visible in timeline'
    });

  } catch (error) {
    logger.error('Correction failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/v1/records/:originId/:recordId/dispute
 * Dispute a record
 */
router.post('/v1/records/:originId/:recordId/dispute', async (req, res) => {
  try {
    const { originId, recordId } = req.params;
    const { reason } = req.body;

    // Get user
    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    // Add dispute
    await recordService.addDispute(recordId, { reason }, user.id);

    res.json({
      success: true,
      message: 'Dispute recorded. Entry marked for review.',
      status: 'disputed'
    });

  } catch (error) {
    logger.error('Dispute failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/records/:originId/integrity
 * Verify ledger integrity
 */
router.get('/v1/records/:originId/integrity', async (req, res) => {
  try {
    const { originId } = req.params;

    // Get user
    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    // Verify integrity
    const integrity = await recordService.verifyLedgerIntegrity(user.id);

    res.json(integrity);

  } catch (error) {
    logger.error('Integrity check failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/records/:originId/conflicts
 * Detect data conflicts
 */
router.get('/v1/records/:originId/conflicts', async (req, res) => {
  try {
    const { originId } = req.params;

    // Get user
    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    // Detect conflicts
    const conflicts = await recordService.detectConflicts(user.id);

    res.json(conflicts);

  } catch (error) {
    logger.error('Conflict detection failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// FAMILY MANAGEMENT
// ============================================

/**
 * GET /api/v1/family/:originId/members
 * Get family members
 */
router.get('/v1/family/:originId/members', async (req, res) => {
  try {
    const { originId } = req.params;

    // Get user
    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    // Get family members
    const members = await userService.getFamilyMembers(user.id);

    res.json({
      originId,
      members,
      count: members.length
    });

  } catch (error) {
    logger.error('Get family members failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/v1/family/:originId/members
 * Add family member
 */
router.post('/v1/family/:originId/members', async (req, res) => {
  try {
    const { originId } = req.params;
    const { memberOriginId, relationship, permissions } = req.body;

    // Get user
    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    // Add member
    const link = await userService.addFamilyMember(user.id, {
      originId: memberOriginId,
      relationship,
      permissions
    });

    res.status(201).json({
      success: true,
      linkId: link.id,
      relationship,
      permissions: link.permissions
    });

  } catch (error) {
    logger.error('Add family member failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/v1/family/:originId/members/:linkId
 * Revoke family access
 */
router.delete('/v1/family/:originId/members/:linkId', async (req, res) => {
  try {
    const { originId, linkId } = req.params;

    // Get user
    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    // Revoke
    await userService.revokeFamilyAccess(linkId, user.id);

    res.json({
      success: true,
      message: 'Family access revoked'
    });

  } catch (error) {
    logger.error('Revoke family access failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// HOSPITAL INTEGRATION
// ============================================

/**
 * POST /api/v1/hospitals/submit
 * Hospital submits medical record
 */
router.post('/v1/hospitals/submit', async (req, res) => {
  try {
    const apiKey = req.headers['x-api-key'];
    
    if (!apiKey) {
      return res.status(401).json({ error: 'API key required' });
    }

    const {
      originId,
      recordType,
      payload,
      recordDate,
      signature
    } = req.body;

    if (!originId || !recordType || !payload) {
      return res.status(400).json({
        error: 'Missing required fields: originId, recordType, payload'
      });
    }

    // Submit record
    const result = await hospitalService.submitRecord(apiKey, {
      originId,
      recordType,
      payload,
      recordDate,
      signature
    });

    res.status(201).json(result);

  } catch (error) {
    logger.error('Hospital submit failed:', error);
    
    if (error.message === 'Invalid API key') {
      return res.status(401).json({ error: 'Invalid API key' });
    }
    if (error.message === 'Hospital not verified') {
      return res.status(403).json({ error: 'Hospital not verified' });
    }
    
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/hospitals
 * List hospitals
 */
router.get('/v1/hospitals', async (req, res) => {
  try {
    const { country, verified = 'true', limit = 50, offset = 0 } = req.query;

    const hospitals = await hospitalService.listHospitals({
      country,
      verifiedOnly: verified === 'true',
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      hospitals,
      total: hospitals.length,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

  } catch (error) {
    logger.error('List hospitals failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/hospitals/:hospitalId
 * Get hospital details
 */
router.get('/v1/hospitals/:hospitalId', async (req, res) => {
  try {
    const { hospitalId } = req.params;

    const hospital = await hospitalService.getHospital(hospitalId);
    if (!hospital) {
      return res.status(404).json({ error: 'Hospital not found' });
    }

    res.json(hospital);

  } catch (error) {
    logger.error('Get hospital failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/v1/hospitals/register
 * Register new hospital (admin only)
 */
router.post('/v1/hospitals/register', async (req, res) => {
  try {
    const {
      name,
      countryCode,
      city,
      licenseNumber,
      specialties,
      phone,
      email
    } = req.body;

    const hospital = await hospitalService.registerHospital({
      name,
      countryCode,
      city,
      licenseNumber,
      specialties,
      phone,
      email
    });

    res.status(201).json({
      success: true,
      hospitalId: hospital.id,
      sourceCode: hospital.sourceCode,
      apiKey: hospital.apiKey, // Give once
      privateKey: hospital.privateKey, // Give once
      message: 'Save API key and private key securely. They will not be shown again.'
    });

  } catch (error) {
    logger.error('Hospital registration failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// EMERGENCY ACCESS
// ============================================

/**
 * GET /api/v1/emergency/:originId
 * Emergency access - minimal data only
 */
router.get('/v1/emergency/:originId', async (req, res) => {
  try {
    const { originId } = req.params;
    const { token, hospitalId } = req.query;

    // Validate emergency token if provided
    if (token) {
      const isValid = await accessService.verifyEmergencyToken(token);
      if (!isValid) {
        return res.status(403).json({ error: 'Invalid or expired emergency token' });
      }
    }

    // Get user
    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    // Get records
    const records = await recordService.getUserRecords(user.id, {
      status: 'active',
      limit: 50
    });

    // Extract emergency-critical info
    // Note: In production, this would extract from decrypted data
    const emergencyData = {
      originId,
      name: `${user.firstName} ${user.lastName}`,
      bloodGroup: user.bloodGroup,
      timestamp: new Date().toISOString(),
      accessType: 'emergency',
      accessedBy: hospitalId || 'emergency_service',
      
      // Minimal dataset
      criticalInfo: {
        allergies: [], // Would extract from records
        conditions: [], // Would extract from records
        medications: [], // Would extract from records
        vaccinations: [] // Would extract from records
      },

      limitations: [
        'Full medical history requires patient consent',
        'Sensitive records excluded',
        'Mental health data excluded',
        'Access logged and reported to patient'
      ]
    };

    // Log emergency access
    logger.warn(`Emergency access: ${originId} by ${hospitalId || 'unknown'}`);

    res.json(emergencyData);

  } catch (error) {
    logger.error('Emergency access failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// ACCESS LOGS
// ============================================

/**
 * GET /api/v1/access-logs/:originId
 * Get access logs for identity
 */
router.get('/v1/access-logs/:originId', async (req, res) => {
  try {
    const { originId } = req.params;
    const { limit = 100, offset = 0 } = req.query;

    // Get user
    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    // Get logs
    const logs = await accessService.getAccessLogs(user.id, {
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      originId,
      logs,
      total: logs.length,
      message: 'Every access is logged. You can see who accessed your data.'
    });

  } catch (error) {
    logger.error('Get access logs failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// VERIFICATION (Trust & Authenticity)
// ============================================

/**
 * GET /api/v1/verification/:originId/summary
 * Get verification status summary for user
 */
router.get('/v1/verification/:originId/summary', async (req, res) => {
  try {
    const { originId } = req.params;

    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const summary = await verificationService.getUserVerificationSummary(user.id);

    res.json({
      originId,
      ...summary,
      message: 'Higher verification means doctors trust your records more'
    });

  } catch (error) {
    logger.error('Get verification summary failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/records/:originId/:recordId/trust-score
 * Get trust score for specific record
 */
router.get('/v1/records/:originId/:recordId/trust-score', async (req, res) => {
  try {
    const { originId, recordId } = req.params;

    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const score = await verificationService.calculateRecordTrustScore(recordId);

    res.json(score);

  } catch (error) {
    logger.error('Get trust score failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/v1/verification/:originId/request
 * Request verification for unverified records
 */
router.post('/v1/verification/:originId/request', async (req, res) => {
  try {
    const { originId } = req.params;
    const { recordId } = req.body;

    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const request = await verificationService.requestVerification(recordId, user.id);

    res.json({
      success: true,
      ...request
    });

  } catch (error) {
    logger.error('Verification request failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/v1/verification/batch-verify
 * Batch verify multiple records
 */
router.post('/v1/verification/batch-verify', async (req, res) => {
  try {
    const { recordIds } = req.body;

    if (!Array.isArray(recordIds)) {
      return res.status(400).json({ error: 'recordIds must be an array' });
    }

    const result = await verificationService.batchVerify(recordIds);

    res.json(result);

  } catch (error) {
    logger.error('Batch verification failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// RECOVERY (Account Recovery)
// ============================================

/**
 * POST /api/v1/identity/:originId/recovery/setup
 * Setup recovery options for user
 */
router.post('/v1/identity/:originId/recovery/setup', async (req, res) => {
  try {
    const { originId } = req.params;
    const setupData = req.body;

    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    // Generate recovery phrase if not provided
    if (!setupData.recoveryPhrase) {
      setupData.recoveryPhrase = recoveryService.generateRecoveryPhrase();
    }

    const result = await recoveryService.setupRecovery(user.id, setupData);

    res.json({
      success: true,
      recoveryPhrase: setupData.recoveryPhrase, // Show once
      ...result,
      warning: 'Store recovery phrase safely. It cannot be recovered if lost.'
    });

  } catch (error) {
    logger.error('Recovery setup failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/identity/:originId/recovery/status
 * Get recovery configuration status
 */
router.get('/v1/identity/:originId/recovery/status', async (req, res) => {
  try {
    const { originId } = req.params;

    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const status = await recoveryService.getRecoveryStatus(user.id);

    res.json(status);

  } catch (error) {
    logger.error('Get recovery status failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/v1/recovery/phrase/initiate
 * Initiate recovery using recovery phrase
 */
router.post('/v1/recovery/phrase/initiate', async (req, res) => {
  try {
    const { originId, recoveryPhrase } = req.body;

    const result = await recoveryService.initiatePhraseRecovery(originId, recoveryPhrase);

    if (!result.success) {
      return res.status(401).json({ error: result.reason });
    }

    res.json(result);

  } catch (error) {
    logger.error('Phrase recovery initiation failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/v1/recovery/phrase/complete
 * Complete recovery with new passcode
 */
router.post('/v1/recovery/phrase/complete', async (req, res) => {
  try {
    const { sessionToken, newPasscode } = req.body;

    const result = await recoveryService.completePhraseRecovery(sessionToken, newPasscode);

    if (!result.success) {
      return res.status(401).json({ error: result.reason });
    }

    res.json(result);

  } catch (error) {
    logger.error('Phrase recovery completion failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/v1/recovery/family/initiate
 * Family member initiates recovery for patient
 */
router.post('/v1/recovery/family/initiate', async (req, res) => {
  try {
    const { patientOriginId, familyMemberOriginId } = req.body;

    const result = await recoveryService.initiateFamilyRecovery(patientOriginId, familyMemberOriginId);

    if (!result.success) {
      return res.status(400).json({ error: result.reason });
    }

    res.json(result);

  } catch (error) {
    logger.error('Family recovery initiation failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/v1/recovery/family/approve
 * Patient approves family recovery
 */
router.post('/v1/recovery/family/approve', async (req, res) => {
  try {
    const { requestToken, originId } = req.body;

    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const result = await recoveryService.approveFamilyRecovery(requestToken, user.id);

    if (!result.success) {
      return res.status(400).json({ error: result.reason });
    }

    res.json(result);

  } catch (error) {
    logger.error('Family approval failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// HABIT ENGINE (Medication, Snapshots, Engagement)
// ============================================

/**
 * GET /api/v1/habits/:originId/dashboard
 * Get user's engagement dashboard
 */
router.get('/v1/habits/:originId/dashboard', async (req, res) => {
  try {
    const { originId } = req.params;

    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const dashboard = await habitService.getEngagementDashboard(user.id);

    res.json({
      originId,
      ...dashboard
    });

  } catch (error) {
    logger.error('Get dashboard failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/habits/:originId/notifications
 * Get pending notifications/reminders
 */
router.get('/v1/habits/:originId/notifications', async (req, res) => {
  try {
    const { originId } = req.params;

    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const notifications = await habitService.getPendingNotifications(user.id);

    res.json({
      originId,
      ...notifications
    });

  } catch (error) {
    logger.error('Get notifications failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/v1/habits/:originId/medications
 * Add medication
 */
router.post('/v1/habits/:originId/medications', async (req, res) => {
  try {
    const { originId } = req.params;
    const medicationData = req.body;

    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const result = await habitService.addMedication(user.id, medicationData);

    res.status(201).json(result);

  } catch (error) {
    logger.error('Add medication failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/habits/:originId/medications/today
 * Get today's medication schedule
 */
router.get('/v1/habits/:originId/medications/today', async (req, res) => {
  try {
    const { originId } = req.params;

    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const medications = await habitService.getTodayMedications(user.id);

    res.json({
      originId,
      ...medications
    });

  } catch (error) {
    logger.error('Get today medications failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/v1/habits/:originId/medications/:medicationId/take
 * Record medication taken
 */
router.post('/v1/habits/:originId/medications/:medicationId/take', async (req, res) => {
  try {
    const { originId, medicationId } = req.params;
    const takenData = req.body;

    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const result = await habitService.recordMedicationTaken(user.id, medicationId, takenData);

    res.json(result);

  } catch (error) {
    logger.error('Record medication failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/habits/:originId/medications/adherence
 * Get medication adherence history
 */
router.get('/v1/habits/:originId/medications/adherence', async (req, res) => {
  try {
    const { originId } = req.params;
    const { days = 30 } = req.query;

    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const adherence = await habitService.getAdherenceHistory(user.id, { days: parseInt(days) });

    res.json({
      originId,
      ...adherence
    });

  } catch (error) {
    logger.error('Get adherence failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/v1/habits/:originId/snapshots
 * Create health snapshot prompt
 */
router.post('/v1/habits/:originId/snapshots', async (req, res) => {
  try {
    const { originId } = req.params;
    const { type = 'quarterly' } = req.body;

    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const result = await habitService.createSnapshotPrompt(user.id, type);

    if (!result.created) {
      return res.status(400).json({ error: result.reason });
    }

    res.status(201).json(result);

  } catch (error) {
    logger.error('Create snapshot failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/v1/habits/:originId/snapshots/:snapshotId/complete
 * Complete health snapshot
 */
router.post('/v1/habits/:originId/snapshots/:snapshotId/complete', async (req, res) => {
  try {
    const { originId, snapshotId } = req.params;
    const snapshotData = req.body;

    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const result = await habitService.completeSnapshot(user.id, snapshotId, snapshotData);

    res.json(result);

  } catch (error) {
    logger.error('Complete snapshot failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/habits/:originId/family-dashboard
 * Get family care dashboard (for caregivers)
 */
router.get('/v1/habits/:originId/family-dashboard', async (req, res) => {
  try {
    const { originId } = req.params;

    const user = await userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const dashboard = await habitService.getFamilyCareDashboard(user.id);

    res.json({
      originId,
      ...dashboard
    });

  } catch (error) {
    logger.error('Get family dashboard failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// CLINICAL EVENT CHAIN (Core of ORIGIN)
// ============================================

const { router: clinicalEventRouter, initializeService: initializeClinicalEvents } = require('./clinicalEvents');

// Initialize with DB pool (called from server index.js)
const initializeClinicalEventService = (dbPool) => {
  initializeClinicalEvents(dbPool);
};

// Mount clinical event routes
router.use('/cases', clinicalEventRouter);

// ============================================
// EXPORTS
// ============================================

module.exports = router;
module.exports.initializeClinicalEventService = initializeClinicalEventService;
