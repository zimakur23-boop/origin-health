/**
 * Lab Integration API Routes
 * FHIR R4 Compliant - DHA 2026
 * For Healthcare Providers (Labs, Clinics, Hospitals)
 * 
 * Base Path: /api/v1/lab
 * Authentication: Bearer Token + API Key
 */

const express = require('express');
const router = express.Router();
const Joi = require('joi');
const rateLimit = require('express-rate-limit');

const { mapLabResultToObservation } = require('../services/fhirMappingService');
const { auditLedger } = require('../services/auditLedger');
const { whatsappBot } = require('../services/whatsappBot');
const { pool } = require('../config/database');

// =====================================================
// MIDDLEWARE
// =====================================================

// Rate limiting for lab endpoints
const labRateLimit = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  message: {
    error: 'Rate limit exceeded',
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false
});

// API Key Authentication
const authenticateLab = async (req, res, next) => {
  try {
    const apiKey = req.headers['x-api-key'] || req.headers['authorization']?.replace('Bearer ', '');
    
    if (!apiKey) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'API key required in X-API-Key or Authorization header'
      });
    }

    // Verify API key against database
    const result = await pool.query(
      `SELECT provider_id, name, type, api_enabled, rate_limit 
       FROM providers 
       WHERE api_key_hash = crypt($1, api_key_hash)
       AND api_enabled = TRUE
       AND is_active = TRUE`,
      [apiKey]
    );

    if (result.rows.length === 0) {
      await auditLedger.logEvent(
        'API_ACCESS_DENIED',
        'unknown',
        req.ip,
        { reason: 'Invalid API key', endpoint: req.path },
        'API',
        null
      );
      
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid or disabled API key'
      });
    }

    const provider = result.rows[0];
    
    // Set provider context for RLS
    await pool.query(`SET LOCAL app.current_provider_id = '${provider.provider_id}'`);
    
    req.provider = provider;
    next();
    
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(500).json({
      error: 'Internal Server Error',
      message: 'Authentication failed'
    });
  }
};

// =====================================================
// VALIDATION SCHEMAS
// =====================================================

const submitResultSchema = Joi.object({
  patient: Joi.object({
    upi: Joi.string().pattern(/^UPI-\d{4}-[A-Z]{3}-\d+$/).required()
      .description('Patient National UPI (e.g., UPI-2026-NIK-001)'),
    phoneNumber: Joi.string().pattern(/^254\d{9}$/).required()
      .description('Patient WhatsApp phone number (e.g., 254712345678)'),
    name: Joi.string().min(2).max(200).required()
  }).required(),

  test: Joi.object({
    code: Joi.string().required()
      .description('Internal test code or LOINC code'),
    name: Joi.string().required()
      .description('Human-readable test name'),
    category: Joi.string().valid('hematology', 'chemistry', 'immunology', 'microbiology', 'imaging', 'other')
      .default('other'),
    method: Joi.string().optional()
  }).required(),

  result: Joi.object({
    value: Joi.alternatives().try(
      Joi.number(),
      Joi.string()
    ).required(),
    unit: Joi.string().required()
      .description('Unit of measurement (e.g., g/dL, mmol/L)'),
    referenceRange: Joi.object({
      low: Joi.number().optional(),
      high: Joi.number().optional(),
      text: Joi.string().optional()
    }).optional(),
    interpretation: Joi.string().valid('normal', 'abnormal', 'critical', 'borderline').optional(),
    notes: Joi.string().max(1000).optional()
  }).required(),

  timing: Joi.object({
    collectedAt: Joi.date().iso().required()
      .description('Sample collection timestamp'),
    receivedAt: Joi.date().iso().optional(),
    testedAt: Joi.date().iso().optional(),
    reportedAt: Joi.date().iso().default(() => new Date().toISOString())
  }).required(),

  performer: Joi.object({
    labId: Joi.string().required()
      .description('Lab identifier (e.g., LABCORP-001)'),
    labName: Joi.string().required(),
    technicianId: Joi.string().optional(),
    technicianName: Joi.string().optional(),
    verifiedBy: Joi.string().optional()
  }).required(),

  // Optional: Skip WhatsApp notification
  skipNotification: Joi.boolean().default(false),
  
  // Optional: Custom secure link expiry (hours)
  linkExpiryHours: Joi.number().integer().min(1).max(72).default(4)
});

const batchSubmitSchema = Joi.object({
  results: Joi.array().items(submitResultSchema).min(1).max(100).required()
    .description('Array of up to 100 results'),
  
  batchReference: Joi.string().max(100).optional()
    .description('Client batch identifier for reconciliation')
});

// Note: patientLookupSchema available for future patient search endpoint
// const patientLookupSchema = Joi.object({
//   upi: Joi.string().pattern(/^UPI-\d{4}-[A-Z]{3}-\d+$/).optional(),
//   phoneNumber: Joi.string().pattern(/^254\d{9}$/).optional(),
//   idNumber: Joi.string().optional()
// }).or('upi', 'phoneNumber', 'idNumber');

// =====================================================
// ROUTES
// =====================================================

/**
 * @route   POST /api/v1/lab/submit
 * @desc    Submit a single lab result
 * @access  Private (API Key)
 * 
 * Request Body:
 * {
 *   patient: {
 *     upi: "UPI-2026-NIK-001",
 *     phoneNumber: "254712345678",
 *     name: "John Doe"
 *   },
 *   test: {
 *     code: "CBC",
 *     name: "Complete Blood Count",
 *     category: "hematology"
 *   },
 *   result: {
 *     value: 7.5,
 *     unit: "10*3/uL",
 *     referenceRange: { low: 4.0, high: 11.0 },
 *     interpretation: "normal"
 *   },
 *   timing: {
 *     collectedAt: "2026-04-27T10:00:00Z"
 *   },
 *   performer: {
 *     labId: "LABCORP-001",
 *     labName: "LabCorp Nairobi"
 *   }
 * }
 */
router.post('/submit', 
  labRateLimit,
  authenticateLab,
  async (req, res) => {
    try {
      // Validate input
      const { error, value } = submitResultSchema.validate(req.body);
      if (error) {
        return res.status(400).json({
          error: 'Validation Error',
          message: error.details[0].message,
          field: error.details[0].path.join('.')
        });
      }

      const data = value;
      const provider = req.provider;

      // Check if patient exists, create if not
      let patient = await pool.query(
        'SELECT upi, phone_number FROM patients WHERE upi = $1',
        [data.patient.upi]
      );

      if (patient.rows.length === 0) {
        // Create new patient (minimal info, will be enriched on first WhatsApp interaction)
        await pool.query(
          `INSERT INTO patients (upi, first_name, last_name, phone_number, created_at)
           VALUES ($1, $2, $3, $4, NOW())`,
          [
            data.patient.upi,
            data.patient.name.split(' ')[0],
            data.patient.name.split(' ').slice(1).join(' ') || '',
            data.patient.phoneNumber
          ]
        );

        // Log new patient
        await auditLedger.logEvent(
          'PATIENT_CREATED',
          data.patient.upi,
          provider.provider_id,
          { source: 'lab_integration', lab: provider.name },
          'Patient',
          data.patient.upi
        );
      }

      // Map to FHIR Observation
      const fhirData = {
        patientUPI: data.patient.upi,
        testCode: data.test.code,
        testName: data.test.name,
        value: data.result.value,
        unit: data.result.unit,
        referenceRange: data.result.referenceRange,
        testDate: data.timing.reportedAt,
        labId: data.performer.labId,
        labName: data.performer.labName,
        status: 'final',
        sourceSystem: provider.provider_id
      };

      const fhirObservation = mapLabResultToObservation(fhirData);

      // Store in database
      const observationResult = await pool.query(
        `INSERT INTO fhir_observations (
          patient_upi,
          provider_id,
          status,
          category,
          code_system,
          code,
          code_display,
          value_numeric,
          value_string,
          unit,
          reference_low,
          reference_high,
          interpretation,
          effective_date,
          performer_name,
          performer_id,
          note,
          fhir_json
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
        RETURNING id, fhir_id`,
        [
          data.patient.upi,
          provider.provider_id,
          fhirObservation.status,
          data.test.category || 'laboratory',
          fhirObservation.code.coding[0].system,
          fhirObservation.code.coding[0].code,
          fhirObservation.code.coding[0].display,
          typeof data.result.value === 'number' ? data.result.value : null,
          typeof data.result.value === 'string' ? data.result.value : null,
          fhirObservation.valueQuantity?.unit,
          data.result.referenceRange?.low || null,
          data.result.referenceRange?.high || null,
          data.result.interpretation || null,
          data.timing.reportedAt,
          data.performer.technicianName || data.performer.labName,
          data.performer.technicianId || data.performer.labId,
          data.result.notes || null,
          JSON.stringify(fhirObservation)
        ]
      );

      const observationId = observationResult.rows[0].id;
      const fhirId = observationResult.rows[0].fhir_id;

      // Log to audit chain
      const auditEntry = await auditLedger.logEvent(
        'OBSERVATION_CREATED',
        data.patient.upi,
        provider.provider_id,
        {
          testName: data.test.name,
          testCode: data.test.code,
          lab: provider.name,
          fhirId: fhirId
        },
        'Observation',
        fhirId
      );

      // Send WhatsApp notification (unless skipped)
      let notificationResult = null;
      if (!data.skipNotification) {
        try {
          // Generate secure link
          const secureLink = generateSecureLink(
            data.patient.upi,
            fhirId,
            data.linkExpiryHours
          );

          // Send notification
          await whatsappBot.sendResultNotification(
            data.patient.phoneNumber,
            {
              patientName: data.patient.name.split(' ')[0],
              testName: data.test.name,
              labName: data.performer.labName,
              upi: data.patient.upi,
              secureLink: secureLink
            }
          );

          notificationResult = {
            sent: true,
            channel: 'whatsapp',
            timestamp: new Date().toISOString()
          };

        } catch (notifyError) {
          console.error('WhatsApp notification failed:', notifyError);
          notificationResult = {
            sent: false,
            error: notifyError.message
          };
        }
      }

      // Return success response
      return res.status(201).json({
        success: true,
        message: 'Lab result submitted successfully',
        data: {
          observationId: observationId,
          fhirId: fhirId,
          patientUPI: data.patient.upi,
          testName: data.test.name,
          auditLogId: auditEntry.logId,
          notification: notificationResult,
          fhirResource: fhirObservation
        },
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error submitting lab result:', error);
      
      // Log error
      await auditLedger.logEvent(
        'LAB_SUBMISSION_ERROR',
        req.body?.patient?.upi || 'unknown',
        req.provider?.provider_id || 'unknown',
        { error: error.message, body: req.body },
        'Error',
        null
      );

      return res.status(500).json({
        error: 'Internal Server Error',
        message: 'Failed to process lab result',
        requestId: req.id
      });
    }
  }
);

/**
 * @route   POST /api/v1/lab/batch
 * @desc    Submit multiple results in one request
 * @access  Private (API Key)
 */
router.post('/batch',
  labRateLimit,
  authenticateLab,
  async (req, res) => {
    try {
      // Validate batch input
      const { error, value } = batchSubmitSchema.validate(req.body);
      if (error) {
        return res.status(400).json({
          error: 'Validation Error',
          message: error.details[0].message
        });
      }

      const { results, batchReference } = value;
      const provider = req.provider;

      // Process results
      const processed = [];
      const failed = [];

      for (let i = 0; i < results.length; i++) {
        try {
          // For batch, we'll process sequentially to avoid overwhelming DB
          // In production, consider using a queue (Redis/Bull)
          
          // Simplified: Just map and insert directly
          const data = results[i];
          
          const fhirData = {
            patientUPI: data.patient.upi,
            testCode: data.test.code,
            testName: data.test.name,
            value: data.result.value,
            unit: data.result.unit,
            referenceRange: data.result.referenceRange,
            testDate: data.timing.reportedAt,
            labId: data.performer.labId,
            labName: data.performer.labName,
            status: 'final'
          };

          const fhirObservation = mapLabResultToObservation(fhirData);

          const observationResult = await pool.query(
            `INSERT INTO fhir_observations (
              patient_upi, provider_id, status, category,
              code_system, code, code_display,
              value_numeric, value_string, unit,
              effective_date, fhir_json
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            RETURNING id, fhir_id`,
            [
              data.patient.upi,
              provider.provider_id,
              fhirObservation.status,
              data.test.category || 'laboratory',
              fhirObservation.code.coding[0].system,
              fhirObservation.code.coding[0].code,
              fhirObservation.code.coding[0].display,
              typeof data.result.value === 'number' ? data.result.value : null,
              typeof data.result.value === 'string' ? data.result.value : null,
              fhirObservation.valueQuantity?.unit,
              data.timing.reportedAt,
              JSON.stringify(fhirObservation)
            ]
          );

          processed.push({
            index: i,
            observationId: observationResult.rows[0].id,
            fhirId: observationResult.rows[0].fhir_id,
            patientUPI: data.patient.upi,
            testName: data.test.name,
            status: 'success'
          });

        } catch (itemError) {
          failed.push({
            index: i,
            error: itemError.message,
            patientUPI: results[i]?.patient?.upi,
            status: 'failed'
          });
        }
      }

      // Log batch submission
      await auditLedger.logEvent(
        'BATCH_SUBMISSION',
        'batch',
        provider.provider_id,
        {
          batchReference: batchReference || null,
          total: results.length,
          processed: processed.length,
          failed: failed.length
        },
        'Batch',
        batchReference || 'unknown'
      );

      return res.status(200).json({
        success: failed.length === 0,
        batchReference: batchReference || null,
        summary: {
          total: results.length,
          processed: processed.length,
          failed: failed.length
        },
        processed,
        failed: failed.length > 0 ? failed : undefined,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Batch submission error:', error);
      return res.status(500).json({
        error: 'Internal Server Error',
        message: 'Batch processing failed'
      });
    }
  }
);

/**
 * @route   GET /api/v1/lab/patient/:upi
 * @desc    Look up patient by UPI (with consent check)
 * @access  Private (API Key)
 */
router.get('/patient/:upi',
  labRateLimit,
  authenticateLab,
  async (req, res) => {
    try {
      const { upi } = req.params;
      const provider = req.provider;

      // Check if provider has active consent
      const consentResult = await pool.query(
        `SELECT id, data_types, expires_at 
         FROM consent_records 
         WHERE patient_upi = $1 
         AND grantee_provider_id = $2
         AND status = 'active'
         AND expires_at > NOW()`,
        [upi, provider.provider_id]
      );

      const hasConsent = consentResult.rows.length > 0;

      // Get patient basic info
      const patientResult = await pool.query(
        `SELECT 
          upi,
          first_name,
          last_name,
          date_of_birth,
          gender,
          phone_number,
          is_active,
          created_at
         FROM patients 
         WHERE upi = $1`,
        [upi]
      );

      if (patientResult.rows.length === 0) {
        return res.status(404).json({
          error: 'Patient Not Found',
          message: `No patient found with UPI: ${upi}`
        });
      }

      const patient = patientResult.rows[0];

      // Get recent observations (if consent exists)
      let observations = [];
      if (hasConsent) {
        const obsResult = await pool.query(
          `SELECT 
            fhir_id,
            code,
            code_display,
            value_numeric,
            value_string,
            unit,
            interpretation,
            effective_date
           FROM fhir_observations
           WHERE patient_upi = $1
           ORDER BY effective_date DESC
           LIMIT 10`,
          [upi]
        );
        observations = obsResult.rows;
      }

      // Log access
      await auditLedger.logEvent(
        'PATIENT_LOOKUP',
        upi,
        provider.provider_id,
        {
          hasConsent: hasConsent,
          consentId: consentResult.rows[0]?.id || null,
          observationsAccessed: observations.length
        },
        'Patient',
        upi
      );

      return res.json({
        success: true,
        patient: {
          upi: patient.upi,
          name: `${patient.first_name} ${patient.last_name}`,
          dateOfBirth: patient.date_of_birth,
          gender: patient.gender,
          phoneNumber: hasConsent ? patient.phone_number : null,
          isActive: patient.is_active,
          registeredAt: patient.created_at
        },
        consent: {
          hasActiveConsent: hasConsent,
          consentDetails: hasConsent ? {
            id: consentResult.rows[0].id,
            dataTypes: consentResult.rows[0].data_types,
            expiresAt: consentResult.rows[0].expires_at
          } : null
        },
        recentObservations: hasConsent ? observations : [],
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Patient lookup error:', error);
      return res.status(500).json({
        error: 'Internal Server Error',
        message: 'Failed to retrieve patient data'
      });
    }
  }
);

/**
 * @route   GET /api/v1/lab/status
 * @desc    Check API status and provider info
 * @access  Private (API Key)
 */
router.get('/status',
  authenticateLab,
  async (req, res) => {
    try {
      const provider = req.provider;
      
      // Get submission stats
      const statsResult = await pool.query(
        `SELECT 
          COUNT(*) as total_submissions,
          COUNT(CASE WHEN created_at > NOW() - INTERVAL '24 hours' THEN 1 END) as last_24h,
          COUNT(CASE WHEN created_at > NOW() - INTERVAL '7 days' THEN 1 END) as last_7d
         FROM fhir_observations
         WHERE provider_id = $1`,
        [provider.provider_id]
      );

      return res.json({
        success: true,
        provider: {
          id: provider.provider_id,
          name: provider.name,
          type: provider.type,
          apiEnabled: provider.api_enabled,
          rateLimit: provider.rate_limit
        },
        stats: statsResult.rows[0],
        apiVersion: '1.0.0',
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Status check error:', error);
      return res.status(500).json({
        error: 'Internal Server Error'
      });
    }
  }
);

// =====================================================
// UTILITY FUNCTIONS
// =====================================================

function generateSecureLink(upi, fhirId, expiryHours = 4) {
  // In production, use JWT or signed URL with expiry
  const token = require('crypto').randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + expiryHours * 60 * 60 * 1000);
  
  // Store token in database (simplified)
  // In production, use Redis with TTL
  
  return `https://origin.health/view/${fhirId}?token=${token}&expires=${expiresAt.getTime()}`;
}

// =====================================================
// ERROR HANDLERS
// =====================================================

router.use((err, req, res, next) => {
  console.error('Lab API Error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

module.exports = router;
