/**
 * Hospital Integration API
 * FHIR-compatible endpoints for real-world hospital system integration
 * Supports: newborn registration, record updates, access requests
 */

const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { logger } = require('../utils/logger');

// In-memory stores (replace with database in production)
const hospitals = new Map();
const originIdentities = new Map();
const hospitalAccessTokens = new Map();

// FHIR Resource Types supported
const FHIR_RESOURCES = {
  PATIENT: 'Patient',
  OBSERVATION: 'Observation',
  CONDITION: 'Condition',
  MEDICATION: 'Medication',
  IMMUNIZATION: 'Immunization',
  ENCOUNTER: 'Encounter',
  DIAGNOSTIC_REPORT: 'DiagnosticReport'
};

/**
 * Middleware: Verify hospital authentication
 * In production: Use JWT + digital certificates
 */
const authenticateHospital = (req, res, next) => {
  const apiKey = req.headers['x-hospital-api-key'];
  const signature = req.headers['x-hospital-signature'];
  
  if (!apiKey) {
    return res.status(401).json({ error: 'Hospital API key required' });
  }

  // In production: Verify against registered hospitals
  const hospital = hospitals.get(apiKey);
  if (!hospital) {
    return res.status(401).json({ error: 'Invalid hospital credentials' });
  }

  // Verify digital signature
  if (signature) {
    const payload = JSON.stringify(req.body);
    const expectedSig = crypto
      .createHmac('sha256', hospital.secret)
      .update(payload)
      .digest('hex');
    
    if (signature !== expectedSig) {
      return res.status(401).json({ error: 'Invalid signature' });
    }
  }

  req.hospital = hospital;
  next();
};

/**
 * POST /api/hospitals/register
 * Register a new hospital/system for ORIGIN integration
 */
router.post('/register', async (req, res) => {
  try {
    const { 
      name, 
      licenseNumber, 
      country, 
      city,
      contactEmail,
      systemType
    } = req.body;

    if (!name || !licenseNumber || !country) {
      return res.status(400).json({ 
        error: 'Missing required fields: name, licenseNumber, country' 
      });
    }

    const hospitalId = `HOSP-${uuidv4().split('-')[0].toUpperCase()}`;
    const apiKey = `key_${crypto.randomBytes(16).toString('hex')}`;
    const secret = crypto.randomBytes(32).toString('hex');

    const hospital = {
      id: hospitalId,
      name,
      licenseNumber,
      country,
      city,
      contactEmail,
      systemType: systemType || 'hospital',
      apiKey,
      secret,
      status: 'pending',
      registeredAt: new Date().toISOString(),
      verifiedAt: null,
      permissions: ['read', 'write'],
      allowedOperations: [
        'create_origin',
        'update_record',
        'read_emergency'
      ]
    };

    hospitals.set(apiKey, hospital);

    logger.info(`Hospital registered: ${name} (${hospitalId})`);

    res.status(201).json({
      success: true,
      hospitalId,
      apiKey,
      message: 'Hospital registered. Verification required before full access.'
    });

  } catch (error) {
    logger.error('Hospital registration failed:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

/**
 * POST /api/hospitals/origin/create
 * Create new ORIGIN ID at birth or first visit
 */
router.post('/origin/create', authenticateHospital, async (req, res) => {
  try {
    const {
      birthRecord,
      parentOriginId,
      hospitalRecordId
    } = req.body;

    if (!birthRecord || !birthRecord.dateOfBirth) {
      return res.status(400).json({ 
        error: 'Birth record with dateOfBirth required' 
      });
    }

    // Generate ORIGIN ID
    const country = req.hospital.country;
    const year = new Date().getFullYear();
    const sequence = originIdentities.size + 1;
    const originId = `ORG-${country}-${year}-${String(sequence).padStart(8, '0')}`;

    // Create identity
    const identity = {
      id: originId,
      type: 'individual',
      status: 'active',
      created: {
        at: new Date().toISOString(),
        by: req.hospital.id,
        method: 'birth_registration'
      },
      profile: {
        firstName: birthRecord.firstName || 'Baby',
        lastName: birthRecord.lastName || 'Unknown',
        dateOfBirth: birthRecord.dateOfBirth,
        gender: birthRecord.gender,
        birthWeight: birthRecord.weight,
        bloodGroup: birthRecord.bloodGroup || null
      },
      parentOriginId: parentOriginId || null,
      hospitalLinks: [{
        hospitalId: req.hospital.id,
        hospitalName: req.hospital.name,
        recordId: hospitalRecordId,
        linkedAt: new Date().toISOString()
      }],
      emergencyData: {
        bloodGroup: birthRecord.bloodGroup || null,
        allergies: [],
        conditions: [],
        emergencyContact: null
      },
      timeline: [{
        type: 'birth',
        date: birthRecord.dateOfBirth,
        hospital: req.hospital.name,
        details: birthRecord
      }],
      tier: 'INDIVIDUAL',
      accessLog: [{
        action: 'CREATED',
        actor: req.hospital.id,
        timestamp: new Date().toISOString()
      }]
    };

    originIdentities.set(originId, identity);

    // Link to parent if provided
    if (parentOriginId) {
      const parent = originIdentities.get(parentOriginId);
      if (parent && parent.tier === 'FAMILY') {
        parent.members = parent.members || [];
        parent.members.push({
          originId,
          relationship: 'child',
          addedAt: new Date().toISOString()
        });
      }
    }

    logger.info(`ORIGIN created: ${originId} at ${req.hospital.name}`);

    res.status(201).json({
      success: true,
      originId,
      qrCode: generateQRCode(originId),
      message: 'ORIGIN identity created successfully',
      nextSteps: [
        'Share ORIGIN ID with parents',
        'Print emergency card',
        'Schedule first vaccination'
      ]
    });

  } catch (error) {
    logger.error('ORIGIN creation failed:', error);
    res.status(500).json({ error: 'Failed to create ORIGIN identity' });
  }
});

/**
 * POST /api/hospitals/origin/update
 * Add/update medical record
 */
router.post('/origin/update', authenticateHospital, async (req, res) => {
  try {
    const {
      originId,
      eventType,
      data,
      doctorId,
      doctorName
    } = req.body;

    if (!originId || !eventType || !data) {
      return res.status(400).json({ 
        error: 'Missing required fields: originId, eventType, data' 
      });
    }

    const identity = originIdentities.get(originId);
    if (!identity) {
      return res.status(404).json({ error: 'ORIGIN identity not found' });
    }

    // Validate event type
    const validTypes = Object.values(FHIR_RESOURCES).map(t => t.toLowerCase());
    if (!validTypes.includes(eventType.toLowerCase())) {
      return res.status(400).json({ 
        error: `Invalid event type. Must be one of: ${validTypes.join(', ')}` 
      });
    }

    // Create timeline entry
    const entry = {
      id: `evt_${uuidv4().split('-')[0]}`,
      type: eventType.toLowerCase(),
      date: data.date || new Date().toISOString(),
      hospital: {
        id: req.hospital.id,
        name: req.hospital.name
      },
      doctor: {
        id: doctorId,
        name: doctorName
      },
      data: data,
      verified: true,
      addedAt: new Date().toISOString()
    };

    // Add to timeline
    identity.timeline = identity.timeline || [];
    identity.timeline.push(entry);

    // Update emergency data if applicable
    if (eventType === 'immunization') {
      identity.emergencyData.vaccines = identity.emergencyData.vaccines || [];
      identity.emergencyData.vaccines.push({
        vaccine: data.vaccine,
        date: data.date,
        dose: data.dose
      });
    }

    if (data.bloodGroup) {
      identity.profile.bloodGroup = data.bloodGroup;
      identity.emergencyData.bloodGroup = data.bloodGroup;
    }

    if (data.allergies) {
      identity.emergencyData.allergies = [
        ...identity.emergencyData.allergies,
        ...data.allergies
      ];
    }

    // Log access
    identity.accessLog.push({
      action: 'RECORD_ADDED',
      actor: req.hospital.id,
      recordType: eventType,
      timestamp: new Date().toISOString()
    });

    logger.info(`Record added: ${eventType} to ${originId} by ${req.hospital.name}`);

    res.json({
      success: true,
      entryId: entry.id,
      originId,
      message: `${eventType} record added successfully`,
      verification: {
        verified: true,
        by: req.hospital.name,
        at: entry.addedAt
      }
    });

  } catch (error) {
    logger.error('Record update failed:', error);
    res.status(500).json({ error: 'Failed to update record' });
  }
});

/**
 * GET /api/hospitals/origin/:originId/emergency
 * Read emergency data (always allowed)
 */
router.get('/origin/:originId/emergency', async (req, res) => {
  try {
    const { originId } = req.params;
    
    const identity = originIdentities.get(originId);
    if (!identity) {
      return res.status(404).json({ error: 'ORIGIN identity not found' });
    }

    // Log emergency access
    identity.accessLog.push({
      action: 'EMERGENCY_ACCESS',
      actor: req.hospital?.id || 'emergency_unknown',
      timestamp: new Date().toISOString(),
      ip: req.ip
    });

    res.json({
      originId: identity.id,
      emergencyData: identity.emergencyData,
      profile: {
        firstName: identity.profile.firstName,
        lastName: identity.profile.lastName,
        dateOfBirth: identity.profile.dateOfBirth,
        gender: identity.profile.gender
      },
      message: 'Emergency data retrieved',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    logger.error('Emergency access failed:', error);
    res.status(500).json({ error: 'Failed to retrieve emergency data' });
  }
});

/**
 * POST /api/hospitals/access/request
 * Request access to full medical history
 */
router.post('/access/request', authenticateHospital, async (req, res) => {
  try {
    const {
      originId,
      purpose,
      requestedBy,
      duration = 24 // hours
    } = req.body;

    const identity = originIdentities.get(originId);
    if (!identity) {
      return res.status(404).json({ error: 'ORIGIN identity not found' });
    }

    // Generate access token
    const token = `acc_${crypto.randomBytes(16).toString('hex')}`;
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + duration);

    const access = {
      token,
      originId,
      hospitalId: req.hospital.id,
      hospitalName: req.hospital.name,
      purpose,
      requestedBy,
      status: 'pending', // Requires patient approval
      requestedAt: new Date().toISOString(),
      expiresAt: expiresAt.toISOString(),
      approvedAt: null,
      approvedBy: null
    };

    hospitalAccessTokens.set(token, access);

    // Notify patient/parent (in production: push notification)
    logger.info(`Access requested: ${token} for ${originId} by ${req.hospital.name}`);

    res.json({
      success: true,
      token,
      status: 'pending',
      message: 'Access request sent to patient for approval',
      expiresAt: access.expiresAt,
      patientAction: 'Approve via ORIGIN app or QR scan'
    });

  } catch (error) {
    logger.error('Access request failed:', error);
    res.status(500).json({ error: 'Failed to request access' });
  }
});

/**
 * POST /api/hospitals/access/approve
 * Patient approves hospital access
 */
router.post('/access/approve', async (req, res) => {
  try {
    const { token, patientOriginId, pin } = req.body;

    const access = hospitalAccessTokens.get(token);
    if (!access) {
      return res.status(404).json({ error: 'Access request not found or expired' });
    }

    if (access.originId !== patientOriginId) {
      return res.status(403).json({ error: 'Unauthorized to approve this request' });
    }

    // In production: Verify PIN/biometric
    // if (!verifyPatientAuth(patientOriginId, pin)) {
    //   return res.status(401).json({ error: 'Authentication failed' });
    // }

    access.status = 'approved';
    access.approvedAt = new Date().toISOString();
    access.approvedBy = patientOriginId;

    // Log approval
    const identity = originIdentities.get(patientOriginId);
    identity.accessLog.push({
      action: 'ACCESS_APPROVED',
      actor: patientOriginId,
      hospital: access.hospitalName,
      token,
      timestamp: new Date().toISOString()
    });

    logger.info(`Access approved: ${token} for ${patientOriginId}`);

    res.json({
      success: true,
      message: 'Access approved',
      validUntil: access.expiresAt,
      hospital: access.hospitalName
    });

  } catch (error) {
    logger.error('Access approval failed:', error);
    res.status(500).json({ error: 'Failed to approve access' });
  }
});

/**
 * GET /api/hospitals/fhir/Patient/:originId
 * FHIR-compatible patient read
 */
router.get('/fhir/Patient/:originId', authenticateHospital, async (req, res) => {
  try {
    const { originId } = req.params;
    const accessToken = req.headers['x-access-token'];

    // Verify access token
    const access = hospitalAccessTokens.get(accessToken);
    if (!access || access.originId !== originId || access.status !== 'approved') {
      return res.status(403).json({ 
        error: 'Access denied. Valid access token required.' 
      });
    }

    const identity = originIdentities.get(originId);
    if (!identity) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    // Return FHIR format
    const fhirPatient = {
      resourceType: 'Patient',
      id: originId,
      identifier: [{
        system: 'https://origin.health/id',
        value: originId
      }],
      name: [{
        use: 'official',
        family: identity.profile.lastName,
        given: [identity.profile.firstName]
      }],
      birthDate: identity.profile.dateOfBirth,
      gender: identity.profile.gender,
      // Include medical history as FHIR resources
      contained: identity.timeline.map(entry => ({
        resourceType: entry.type,
        id: entry.id,
        status: 'final',
        effectiveDateTime: entry.date,
        ...entry.data
      }))
    };

    res.json(fhirPatient);

  } catch (error) {
    logger.error('FHIR read failed:', error);
    res.status(500).json({ error: 'Failed to retrieve patient data' });
  }
});

// Helper functions
function generateQRCode(originId) {
  // In production: Generate actual QR code image
  // For demo: return data URL structure
  return `origin://emergency/${originId}`;
}

module.exports = router;
