/**
 * Clinical Event Chain API Routes
 * Core of ORIGIN - Temporal reasoning for medical decisions
 */

const express = require('express');
const router = express.Router();
const ClinicalEventService = require('../services/clinicalEventService');
const logger = require('../utils/logger');

// Initialize service with DB pool
let clinicalEventService;
const initializeService = (dbPool) => {
  clinicalEventService = new ClinicalEventService(dbPool);
};

// ============================================
// CLINICAL CASES
// ============================================

/**
 * POST /api/v1/cases
 * Create a new clinical case (illness episode)
 */
router.post('/', async (req, res) => {
  try {
    const { originId } = req.body;
    const caseData = req.body;

    // Get user (in production, validate authentication)
    const user = await req.app.locals.userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const newCase = await clinicalEventService.createCase(user.id, originId, caseData);

    // Log access
    await clinicalEventService.logAccess({
      patientId: user.id,
      accessedBy: user.id,
      accessorType: 'patient',
      action: 'create',
      resourceType: 'case',
      resourceId: newCase.id,
      consentType: 'self'
    });

    res.status(201).json({
      message: 'Clinical case created',
      case: newCase
    });

  } catch (error) {
    logger.error('Create case failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/cases/patient/:originId
 * Get all cases for a patient
 */
router.get('/patient/:originId', async (req, res) => {
  try {
    const { originId } = req.params;

    const cases = await clinicalEventService.getPatientCases(originId);

    res.json({
      originId,
      cases,
      count: cases.length
    });

  } catch (error) {
    logger.error('Get patient cases failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/cases/:caseId
 * Get full case timeline (doctor 10-second view)
 */
router.get('/:caseId', async (req, res) => {
  try {
    const { caseId } = req.params;
    const { includeEvidence = 'true', includeTrust = 'true' } = req.query;

    const timeline = await clinicalEventService.getCaseTimeline(caseId, {
      includeEvidence: includeEvidence === 'true',
      includeTrustScores: includeTrust === 'true'
    });

    // Log access
    await clinicalEventService.logAccess({
      patientId: timeline.case.patient.originId,
      accessorType: 'doctor',
      action: 'view',
      resourceType: 'case',
      resourceId: caseId
    });

    res.json(timeline);

  } catch (error) {
    logger.error('Get case timeline failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// CLINICAL EVENTS
// ============================================

/**
 * POST /api/v1/cases/:caseId/events
 * Add clinical event to a case
 */
router.post('/:caseId/events', async (req, res) => {
  try {
    const { caseId } = req.params;
    const { originId, eventData } = req.body;

    const user = await req.app.locals.userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const event = await clinicalEventService.addEvent(user.id, caseId, eventData);

    // Log access
    await clinicalEventService.logAccess({
      patientId: user.id,
      accessedBy: user.id,
      accessorType: eventData.createdByType || 'patient',
      action: 'create',
      resourceType: 'event',
      resourceId: event.id,
      caseId,
      consentType: 'self'
    });

    res.status(201).json({
      message: 'Clinical event added',
      event
    });

  } catch (error) {
    logger.error('Add clinical event failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/v1/events/:eventId/verify
 * Verify an event (by hospital/lab)
 */
router.post('/events/:eventId/verify', async (req, res) => {
  try {
    const { eventId } = req.params;
    const { sourceId, verifiedBy } = req.body;

    const event = await clinicalEventService.verifyEvent(eventId, sourceId, verifiedBy);

    res.json({
      message: 'Event verified',
      event
    });

  } catch (error) {
    logger.error('Verify event failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// EVIDENCE
// ============================================

/**
 * POST /api/v1/cases/:caseId/events/:eventId/evidence
 * Attach evidence to an event
 */
router.post('/:caseId/events/:eventId/evidence', async (req, res) => {
  try {
    const { caseId, eventId } = req.params;
    const { originId, evidenceData } = req.body;

    const user = await req.app.locals.userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const evidence = await clinicalEventService.addEvidence(user.id, caseId, eventId, evidenceData);

    res.status(201).json({
      message: 'Evidence added',
      evidence
    });

  } catch (error) {
    logger.error('Add evidence failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// PATIENT SUMMARY
// ============================================

/**
 * GET /api/v1/cases/patient/:originId/emergency-summary
 * Get patient emergency summary (quick doctor view)
 */
router.get('/patient/:originId/emergency-summary', async (req, res) => {
  try {
    const { originId } = req.params;

    const summary = await clinicalEventService.getPatientEmergencySummary(originId);

    // Log emergency access
    await clinicalEventService.logAccess({
      patientId: summary.patient.id,
      accessorType: 'doctor',
      action: 'view',
      resourceType: 'emergency_card',
      consentType: 'emergency'
    });

    res.json(summary);

  } catch (error) {
    logger.error('Get emergency summary failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// CASE SHARING
// ============================================

/**
 * POST /api/v1/cases/:caseId/share
 * Create temporary share for doctor access
 */
router.post('/:caseId/share', async (req, res) => {
  try {
    const { caseId } = req.params;
    const { originId, shareData } = req.body;

    const user = await req.app.locals.userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const share = await clinicalEventService.createCaseShare(caseId, user.id, shareData);

    // Generate share link
    const shareLink = `${process.env.FRONTEND_URL || 'https://origin.health'}/doctor-access/${share.access_token}`;

    res.status(201).json({
      message: 'Case shared',
      share: {
        id: share.id,
        accessToken: share.access_token,
        shareLink,
        expiresAt: share.expires_at,
        permissions: share.permissions
      }
    });

  } catch (error) {
    logger.error('Create case share failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/v1/cases/shares/:shareId/revoke
 * Revoke a case share
 */
router.post('/shares/:shareId/revoke', async (req, res) => {
  try {
    const { shareId } = req.params;
    const { originId } = req.body;

    const user = await req.app.locals.userService.getUserByOriginId(originId);
    if (!user) {
      return res.status(404).json({ error: 'Identity not found' });
    }

    const share = await clinicalEventService.revokeCaseShare(shareId, user.id);

    res.json({
      message: 'Case share revoked',
      share
    });

  } catch (error) {
    logger.error('Revoke case share failed:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/v1/doctor-access/:token
 * Access case via share token (doctor view)
 */
router.get('/doctor-access/:token', async (req, res) => {
  try {
    const { token } = req.params;

    // Validate token and get case
    const shareResult = await clinicalEventService.db.query(
      `SELECT cs.*, cc.id as case_id, cc.origin_id
       FROM case_shares cs
       JOIN clinical_cases cc ON cs.case_id = cc.id
       WHERE cs.access_token = $1 AND cs.status = 'active' AND cs.expires_at > CURRENT_TIMESTAMP`,
      [token]
    );

    if (shareResult.rows.length === 0) {
      return res.status(403).json({ error: 'Invalid or expired access token' });
    }

    const share = shareResult.rows[0];

    // Update access count
    await clinicalEventService.db.query(
      'UPDATE case_shares SET access_count = access_count + 1, last_accessed_at = CURRENT_TIMESTAMP WHERE id = $1',
      [share.id]
    );

    // Get case timeline
    const timeline = await clinicalEventService.getCaseTimeline(share.case_id);

    // Log access
    await clinicalEventService.logAccess({
      patientId: share.patient_id,
      accessorType: 'doctor',
      action: 'view',
      resourceType: 'case',
      resourceId: share.case_id,
      consentType: 'shared_link'
    });

    res.json({
      ...timeline,
      access: {
        sharedWithType: share.shared_with_type,
        permissions: share.permissions,
        expiresAt: share.expires_at
      }
    });

  } catch (error) {
    logger.error('Doctor access failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// AUDIT LOGS
// ============================================

/**
 * GET /api/v1/cases/:caseId/access-logs
 * Get access logs for a case
 */
router.get('/:caseId/access-logs', async (req, res) => {
  try {
    const { caseId } = req.params;
    const { limit = 100 } = req.query;

    const logs = await clinicalEventService.db.query(
      `SELECT al.*, u.first_name, u.last_name
       FROM access_logs al
       LEFT JOIN users u ON al.accessed_by = u.id
       WHERE al.case_id = $1
       ORDER BY al.created_at DESC
       LIMIT $2`,
      [caseId, parseInt(limit)]
    );

    res.json({
      caseId,
      logs: logs.rows,
      count: logs.rows.length
    });

  } catch (error) {
    logger.error('Get access logs failed:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = { router, initializeService };
