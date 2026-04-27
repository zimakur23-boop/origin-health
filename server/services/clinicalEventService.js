/**
 * Clinical Event Chain Service
 * Core of ORIGIN - Temporal reasoning graph for medical decisions
 * 
 * Principles:
 * 1. Every update is an event, not a record edit
 * 2. Nothing is overwritten - only appended with reasoning
 * 3. Full audit trail with cryptographic integrity
 * 4. Trust scoring for doctor confidence
 */

const crypto = require('crypto');
const logger = require('../utils/logger');

class ClinicalEventService {
  constructor(dbPool) {
    this.db = dbPool;
  }

  /**
   * Hash event content for integrity verification
   */
  _hashEvent(eventData, previousHash = '') {
    const content = JSON.stringify({
      caseId: eventData.case_id,
      eventType: eventData.event_type,
      clinicalNote: eventData.clinical_note,
      reasoning: eventData.reasoning,
      eventTime: eventData.event_time,
      createdBy: eventData.created_by_type,
      previousHash
    });
    return crypto.createHash('sha256').update(content).digest('hex');
  }

  /**
   * Calculate trust score for an event
   */
  async _calculateTrustScore(eventId, eventData) {
    let sourceVerifiedScore = 0;
    let chainIntegrityScore = 100;
    let recencyScore = 50;
    let evidenceAttachedScore = 0;
    let factors = [];

    // Source verification (0-40 points)
    if (eventData.verified && eventData.verified_at) {
      sourceVerifiedScore = 40;
    } else if (eventData.created_by_type === 'doctor' || eventData.created_by_type === 'hospital') {
      sourceVerifiedScore = 30;
    } else if (eventData.created_by_type === 'patient') {
      sourceVerifiedScore = 10;
      factors.push('patient_reported');
    } else {
      sourceVerifiedScore = 5;
      factors.push('unverified_source');
    }

    // Recency score (0-30 points)
    const eventDate = new Date(eventData.event_time);
    const now = new Date();
    const daysOld = Math.floor((now - eventDate) / (1000 * 60 * 60 * 24));
    
    if (daysOld < 7) recencyScore = 30;
    else if (daysOld < 30) recencyScore = 25;
    else if (daysOld < 90) recencyScore = 20;
    else if (daysOld < 365) recencyScore = 15;
    else {
      recencyScore = 10;
      factors.push('historical_data');
    }

    // Evidence attached (0-30 points)
    const evidenceResult = await this.db.query(
      'SELECT COUNT(*) FROM evidence WHERE event_id = $1 AND verified = true',
      [eventId]
    );
    const evidenceCount = parseInt(evidenceResult.rows[0].count);
    
    if (evidenceCount > 0) {
      evidenceAttachedScore = Math.min(30, evidenceCount * 15);
    } else {
      factors.push('no_evidence_attached');
    }

    const overallScore = sourceVerifiedScore + chainIntegrityScore + recencyScore + evidenceAttachedScore;

    // Save trust score
    await this.db.query(
      `INSERT INTO trust_scores 
       (event_id, source_verified_score, chain_integrity_score, recency_score, evidence_attached_score, overall_score, factors)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (event_id) DO UPDATE SET
       source_verified_score = $2, chain_integrity_score = $3, recency_score = $4, 
       evidence_attached_score = $5, overall_score = $6, factors = $7, computed_at = CURRENT_TIMESTAMP`,
      [eventId, sourceVerifiedScore, chainIntegrityScore, recencyScore, evidenceAttachedScore, overallScore, JSON.stringify(factors)]
    );

    return { overallScore, trustLevel: this._getTrustLevel(overallScore), factors };
  }

  _getTrustLevel(score) {
    if (score >= 90) return 'verified';
    if (score >= 70) return 'trusted';
    if (score >= 40) return 'needs_review';
    return 'unverified';
  }

  /**
   * Create a new clinical case (illness episode)
   */
  async createCase(userId, originId, caseData) {
    const { title, caseType = 'general', primaryDoctorId, authorizedSources = [] } = caseData;

    const result = await this.db.query(
      `INSERT INTO clinical_cases 
       (user_id, origin_id, title, case_type, primary_doctor_id, authorized_sources)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [userId, originId, title, caseType, primaryDoctorId, authorizedSources]
    );

    logger.info(`Clinical case created: ${result.rows[0].id} for ${originId}`);
    return result.rows[0];
  }

  /**
   * Add clinical event to a case (append-only)
   */
  async addEvent(userId, caseId, eventData) {
    const {
      eventType,
      clinicalNote,
      reasoning,
      statusChange,
      parentEventId,
      eventTime,
      createdByType,
      sourceId,
      evidenceId
    } = eventData;

    // Get next sequence number for this case
    const seqResult = await this.db.query(
      'SELECT COALESCE(MAX(event_sequence), 0) + 1 as next_seq FROM clinical_events WHERE case_id = $1',
      [caseId]
    );
    const eventSequence = seqResult.rows[0].next_seq;

    // Get previous event hash for chain integrity
    const prevHashResult = await this.db.query(
      'SELECT event_hash FROM clinical_events WHERE case_id = $1 ORDER BY event_sequence DESC LIMIT 1',
      [caseId]
    );
    const previousHash = prevHashResult.rows[0]?.event_hash || '';

    // Calculate event hash
    const eventHash = this._hashEvent({
      case_id: caseId,
      event_type: eventType,
      clinical_note: clinicalNote,
      reasoning,
      event_time: eventTime,
      created_by_type: createdByType
    }, previousHash);

    const result = await this.db.query(
      `INSERT INTO clinical_events 
       (case_id, user_id, event_type, clinical_note, reasoning, status_change, 
        parent_event_id, event_sequence, event_time, created_by_type, source_id, 
        verified, evidence_id, event_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       RETURNING *`,
      [caseId, userId, eventType, clinicalNote, reasoning, statusChange,
       parentEventId, eventSequence, eventTime, createdByType, sourceId,
       !!sourceId, evidenceId, eventHash]
    );

    const event = result.rows[0];

    // Calculate trust score
    const trustScore = await this._calculateTrustScore(event.id, event);

    logger.info(`Clinical event added: ${event.id} (type: ${eventType}, seq: ${eventSequence})`);
    
    return { ...event, trustScore };
  }

  /**
   * Attach evidence to an event
   */
  async addEvidence(userId, caseId, eventId, evidenceData) {
    const {
      evidenceType,
      title,
      description,
      fileUrl,
      fileHash,
      extractedData,
      sourceId,
      sourceType,
      performedAt,
      normalRange,
      isAbnormal
    } = evidenceData;

    // Hash evidence content
    const evidenceHash = crypto.createHash('sha256')
      .update(JSON.stringify({ eventId, title, extractedData, fileHash }))
      .digest('hex');

    const result = await this.db.query(
      `INSERT INTO evidence 
       (event_id, case_id, user_id, evidence_type, title, description, file_url, file_hash,
        extracted_data, source_id, source_type, performed_at, normal_range, is_abnormal, evidence_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       RETURNING *`,
      [eventId, caseId, userId, evidenceType, title, description, fileUrl, fileHash,
       JSON.stringify(extractedData), sourceId, sourceType, performedAt, 
       JSON.stringify(normalRange), isAbnormal, evidenceHash]
    );

    // Update trust score since evidence was added
    const eventResult = await this.db.query('SELECT * FROM clinical_events WHERE id = $1', [eventId]);
    if (eventResult.rows[0]) {
      await this._calculateTrustScore(eventId, eventResult.rows[0]);
    }

    logger.info(`Evidence added: ${result.rows[0].id} to event ${eventId}`);
    return result.rows[0];
  }

  /**
   * Get full timeline for a case (doctor 10-second view)
   */
  async getCaseTimeline(caseId, options = {}) {
    const { includeEvidence = true, includeTrustScores = true } = options;

    // Get case info
    const caseResult = await this.db.query(
      `SELECT cc.*, u.first_name, u.last_name, u.blood_group, u.date_of_birth
       FROM clinical_cases cc
       JOIN users u ON cc.user_id = u.id
       WHERE cc.id = $1`,
      [caseId]
    );

    if (caseResult.rows.length === 0) {
      throw new Error('Case not found');
    }

    const caseInfo = caseResult.rows[0];

    // Get events in chronological order (latest first for doctor view)
    const eventsResult = await this.db.query(
      `SELECT ce.*, s.name as source_name, s.type as source_type, s.trust_level as source_trust
       FROM clinical_events ce
       LEFT JOIN sources s ON ce.source_id = s.id
       WHERE ce.case_id = $1
       ORDER BY ce.event_sequence DESC`,
      [caseId]
    );

    let events = eventsResult.rows;

    // Add trust scores if requested
    if (includeTrustScores) {
      for (let event of events) {
        const trustResult = await this.db.query(
          'SELECT * FROM trust_scores WHERE event_id = $1',
          [event.id]
        );
        event.trust = trustResult.rows[0] || null;
      }
    }

    // Add evidence if requested
    if (includeEvidence) {
      for (let event of events) {
        const evidenceResult = await this.db.query(
          `SELECT e.*, s.name as source_name
           FROM evidence e
           LEFT JOIN sources s ON e.source_id = s.id
           WHERE e.event_id = $1`,
          [event.id]
        );
        event.evidence = evidenceResult.rows;
      }
    }

    return {
      case: {
        id: caseInfo.id,
        title: caseInfo.title,
        status: caseInfo.status,
        type: caseInfo.case_type,
        startDate: caseInfo.start_date,
        endDate: caseInfo.end_date,
        eventCount: caseInfo.event_count,
        patient: {
          originId: caseInfo.origin_id,
          firstName: caseInfo.first_name,
          lastName: caseInfo.last_name,
          bloodGroup: caseInfo.blood_group,
          age: this._calculateAge(caseInfo.date_of_birth)
        }
      },
      events,
      summary: this._generateTimelineSummary(events)
    };
  }

  /**
   * Get all cases for a patient
   */
  async getPatientCases(originId) {
    const result = await this.db.query(
      `SELECT cc.*, 
              (SELECT COUNT(*) FROM clinical_events WHERE case_id = cc.id) as event_count,
              (SELECT MAX(event_time) FROM clinical_events WHERE case_id = cc.id) as last_activity
       FROM clinical_cases cc
       WHERE cc.origin_id = $1
       ORDER BY cc.created_at DESC`,
      [originId]
    );

    return result.rows;
  }

  /**
   * Get patient summary for doctor emergency view
   */
  async getPatientEmergencySummary(originId) {
    // Get patient basic info
    const patientResult = await this.db.query(
      'SELECT * FROM users WHERE origin_id = $1',
      [originId]
    );
    
    if (patientResult.rows.length === 0) {
      throw new Error('Patient not found');
    }

    const patient = patientResult.rows[0];

    // Get active cases
    const activeCases = await this.db.query(
      `SELECT cc.*, ce.clinical_note, ce.event_type
       FROM clinical_cases cc
       LEFT JOIN LATERAL (
         SELECT * FROM clinical_events 
         WHERE case_id = cc.id 
         ORDER BY event_sequence DESC 
         LIMIT 1
       ) ce ON true
       WHERE cc.origin_id = $1 AND cc.status = 'active'`,
      [originId]
    );

    // Get verified conditions (from confirmed diagnosis events)
    const conditionsResult = await this.db.query(
      `SELECT ce.clinical_note, ce.event_time, ce.status_change, s.name as source
       FROM clinical_events ce
       JOIN clinical_cases cc ON ce.case_id = cc.id
       LEFT JOIN sources s ON ce.source_id = s.id
       WHERE cc.origin_id = $1 
         AND ce.event_type = 'diagnosis'
         AND ce.status_change = 'confirmed'
         AND ce.verified = true
       ORDER BY ce.event_time DESC
       LIMIT 5`,
      [originId]
    );

    // Get allergies (from observation events mentioning allergies)
    const allergiesResult = await this.db.query(
      `SELECT ce.clinical_note, ce.event_time
       FROM clinical_events ce
       JOIN clinical_cases cc ON ce.case_id = cc.id
       WHERE cc.origin_id = $1 
         AND (ce.clinical_note ILIKE '%allerg%' OR ce.clinical_note ILIKE '%reaction%')
         AND ce.verified = true
       ORDER BY ce.event_time DESC
       LIMIT 3`,
      [originId]
    );

    // Get current medications
    const medicationsResult = await this.db.query(
      `SELECT ce.clinical_note, ce.event_time
       FROM clinical_events ce
       JOIN clinical_cases cc ON ce.case_id = cc.id
       WHERE cc.origin_id = $1 
         AND ce.event_type = 'treatment'
         AND ce.event_time > NOW() - INTERVAL '90 days'
       ORDER BY ce.event_time DESC
       LIMIT 5`,
      [originId]
    );

    return {
      patient: {
        originId: patient.origin_id,
        firstName: patient.first_name,
        lastName: patient.last_name,
        bloodGroup: patient.blood_group,
        gender: patient.gender,
        age: this._calculateAge(patient.date_of_birth)
      },
      activeCases: activeCases.rows,
      conditions: conditionsResult.rows.map(r => r.clinical_note),
      allergies: allergiesResult.rows.map(r => r.clinical_note),
      medications: medicationsResult.rows.map(r => r.clinical_note),
      emergencyAccess: true
    };
  }

  /**
   * Verify an event (by hospital/lab)
   */
  async verifyEvent(eventId, sourceId, verifiedBy) {
    const result = await this.db.query(
      `UPDATE clinical_events 
       SET verified = true, verified_at = CURRENT_TIMESTAMP, verified_by = $1, source_id = $2
       WHERE id = $3
       RETURNING *`,
      [verifiedBy, sourceId, eventId]
    );

    if (result.rows.length === 0) {
      throw new Error('Event not found');
    }

    // Recalculate trust score
    await this._calculateTrustScore(eventId, result.rows[0]);

    logger.info(`Event verified: ${eventId} by source ${sourceId}`);
    return result.rows[0];
  }

  /**
   * Log access for audit trail
   */
  async logAccess(accessData) {
    const {
      patientId,
      accessedBy,
      accessorType,
      action,
      resourceType,
      resourceId,
      caseId,
      eventId,
      ipAddress,
      userAgent,
      deviceInfo,
      consentType
    } = accessData;

    // Get previous log hash for chain
    const prevLogResult = await this.db.query(
      'SELECT log_hash FROM access_logs ORDER BY created_at DESC LIMIT 1'
    );
    const previousHash = prevLogResult.rows[0]?.log_hash || '';

    // Create log hash
    const logContent = JSON.stringify({
      patientId, action, resourceType, resourceId, timestamp: new Date().toISOString()
    });
    const logHash = crypto.createHash('sha256').update(logContent + previousHash).digest('hex');

    const result = await this.db.query(
      `INSERT INTO access_logs 
       (patient_id, accessed_by, accessor_type, action, resource_type, resource_id, 
        case_id, event_id, ip_address, user_agent, device_info, consent_type, log_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING *`,
      [patientId, accessedBy, accessorType, action, resourceType, resourceId,
       caseId, eventId, ipAddress, userAgent, JSON.stringify(deviceInfo), consentType, logHash]
    );

    return result.rows[0];
  }

  /**
   * Create a case share (temporary doctor access)
   */
  async createCaseShare(caseId, patientId, shareData) {
    const {
      sharedWithType,
      sharedWithId,
      sharedWithEmail,
      permissions = { view: true, add_events: false },
      expiresIn = '24h'
    } = shareData;

    // Generate access token
    const accessToken = crypto.randomBytes(32).toString('hex');

    // Calculate expiration
    const expiresMap = { '24h': 24, '7days': 168, '30days': 720 };
    const hours = expiresMap[expiresIn] || 24;
    const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);

    const result = await this.db.query(
      `INSERT INTO case_shares 
       (case_id, patient_id, shared_with_type, shared_with_id, shared_with_email, 
        access_token, permissions, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [caseId, patientId, sharedWithType, sharedWithId, sharedWithEmail, 
       accessToken, JSON.stringify(permissions), expiresAt]
    );

    logger.info(`Case share created: ${result.rows[0].id} for case ${caseId}`);
    return result.rows[0];
  }

  /**
   * Revoke a case share
   */
  async revokeCaseShare(shareId, patientId) {
    const result = await this.db.query(
      `UPDATE case_shares 
       SET status = 'revoked', revoked_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND patient_id = $2
       RETURNING *`,
      [shareId, patientId]
    );

    if (result.rows.length === 0) {
      throw new Error('Share not found or not authorized');
    }

    logger.info(`Case share revoked: ${shareId}`);
    return result.rows[0];
  }

  /**
   * Helper: Generate timeline summary for doctor quick view
   */
  _generateTimelineSummary(events) {
    if (!events || events.length === 0) return null;

    const latestEvent = events[0];
    const confirmedDiagnosis = events.find(e => e.event_type === 'diagnosis' && e.status_change === 'confirmed');
    const activeHypothesis = events.find(e => e.event_type === 'hypothesis' && e.status_change === 'suspected');
    const pendingTests = events.filter(e => e.event_type === 'test_ordered' && e.status_change === 'pending').length;

    return {
      currentStatus: latestEvent.clinical_note,
      diagnosis: confirmedDiagnosis?.clinical_note || null,
      suspectedCondition: activeHypothesis?.clinical_note || null,
      pendingTests,
      totalEvents: events.length,
      verifiedEvents: events.filter(e => e.verified).length,
      lastUpdated: latestEvent.created_at
    };
  }

  /**
   * Helper: Calculate age from date of birth
   */
  _calculateAge(dateOfBirth) {
    if (!dateOfBirth) return null;
    const dob = new Date(dateOfBirth);
    const diff = Date.now() - dob.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
  }
}

module.exports = ClinicalEventService;
