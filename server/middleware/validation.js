/**
 * Input Validation Middleware
 * Uses Joi for schema validation on all API endpoints
 * Prevents injection attacks and malformed data
 */

const Joi = require('joi');

// FHIR Bundle Schema
const bundleSchema = Joi.object({
  resourceType: Joi.string().valid('Bundle').required(),
  id: Joi.string().optional(),
  meta: Joi.object().optional(),
  type: Joi.string().valid('transaction', 'batch', 'collection', 'document', 'message').required(),
  total: Joi.number().integer().min(0).optional(),
  link: Joi.array().items(Joi.object()).optional(),
  entry: Joi.array().items(
    Joi.object({
      fullUrl: Joi.string().uri().optional(),
      resource: Joi.object({
        resourceType: Joi.string().valid(
          'Patient', 'Condition', 'Observation', 'Encounter', 'Procedure',
          'Medication', 'MedicationRequest', 'DiagnosticReport', 'Bundle'
        ).required(),
        id: Joi.string().optional(),
        meta: Joi.object().optional()
      }).required(),
      search: Joi.object().optional(),
      request: Joi.object().optional(),
      response: Joi.object().optional()
    })
  ).max(1000).required() // Prevent memory exhaustion
});

// Patient Schema
const patientSchema = Joi.object({
  resourceType: Joi.string().valid('Patient').required(),
  id: Joi.string().optional(),
  identifier: Joi.array().items(
    Joi.object({
      system: Joi.string().uri().required(),
      value: Joi.string().required()
    })
  ).optional(),
  name: Joi.array().items(
    Joi.object({
      use: Joi.string().valid('usual', 'official', 'temp', 'nickname', 'anonymous', 'old', 'maiden').optional(),
      family: Joi.string().required(),
      given: Joi.array().items(Joi.string()).optional()
    })
  ).optional(),
  gender: Joi.string().valid('male', 'female', 'other', 'unknown').optional(),
  birthDate: Joi.date().iso().optional(),
  telecom: Joi.array().items(
    Joi.object({
      system: Joi.string().valid('phone', 'fax', 'email', 'pager', 'url', 'sms', 'other').required(),
      value: Joi.string().required(),
      use: Joi.string().valid('home', 'work', 'temp', 'old', 'mobile').optional()
    })
  ).optional(),
  address: Joi.array().items(
    Joi.object({
      use: Joi.string().valid('home', 'work', 'temp', 'old', 'billing').optional(),
      line: Joi.array().items(Joi.string()).optional(),
      city: Joi.string().optional(),
      district: Joi.string().optional(),
      state: Joi.string().optional(),
      postalCode: Joi.string().optional(),
      country: Joi.string().optional()
    })
  ).optional()
});

// Condition Schema
const conditionSchema = Joi.object({
  resourceType: Joi.string().valid('Condition').required(),
  id: Joi.string().optional(),
  clinicalStatus: Joi.object({
    coding: Joi.array().items(
      Joi.object({
        system: Joi.string().uri().required(),
        code: Joi.string().required(),
        display: Joi.string().optional()
      })
    ).optional()
  }).optional(),
  code: Joi.object({
    coding: Joi.array().items(
      Joi.object({
        system: Joi.string().uri().required(),
        code: Joi.string().required(),
        display: Joi.string().optional()
      })
    ).required()
  }).required(),
  subject: Joi.object({
    reference: Joi.string().required()
  }).required(),
  onsetDateTime: Joi.date().iso().optional(),
  recordedDate: Joi.date().iso().optional()
});

// Observation Schema
const observationSchema = Joi.object({
  resourceType: Joi.string().valid('Observation').required(),
  id: Joi.string().optional(),
  status: Joi.string().valid('registered', 'preliminary', 'final', 'amended', 'corrected', 'cancelled', 'entered-in-error', 'unknown').required(),
  code: Joi.object({
    coding: Joi.array().items(
      Joi.object({
        system: Joi.string().uri().required(),
        code: Joi.string().required(),
        display: Joi.string().optional()
      })
    ).required()
  }).required(),
  subject: Joi.object({
    reference: Joi.string().required()
  }).required(),
  effectiveDateTime: Joi.date().iso().optional(),
  valueQuantity: Joi.object({
    value: Joi.number().required(),
    unit: Joi.string().required(),
    system: Joi.string().uri().optional(),
    code: Joi.string().optional()
  }).optional(),
  valueString: Joi.string().max(1000).optional(),
  component: Joi.array().items(
    Joi.object({
      code: Joi.object().required(),
      valueQuantity: Joi.object().optional()
    })
  ).optional()
});

// Clinical Case Schema
const clinicalCaseSchema = Joi.object({
  patientId: Joi.string().required().max(50),
  title: Joi.string().required().max(200),
  description: Joi.string().max(1000).optional(),
  status: Joi.string().valid('active', 'resolved', 'chronic', 'monitoring').required(),
  priority: Joi.string().valid('low', 'medium', 'high', 'critical').optional(),
  assignedTo: Joi.string().max(100).optional(),
  metadata: Joi.object().optional()
});

// Clinical Event Schema
const clinicalEventSchema = Joi.object({
  caseId: Joi.string().uuid().required(),
  type: Joi.string().valid(
    'observation', 'hypothesis', 'test_ordered', 'result', 
    'revision', 'diagnosis', 'treatment', 'medication', 'referral'
  ).required(),
  description: Joi.string().required().max(2000),
  reasoning: Joi.string().max(5000).optional(),
  confidence: Joi.number().min(0).max(100).optional(),
  performedBy: Joi.string().max(100).required(),
  evidence: Joi.array().items(
    Joi.object({
      type: Joi.string().valid('lab_result', 'imaging', 'clinical_note', 'external_source').required(),
      reference: Joi.string().max(500).required(),
      description: Joi.string().max(1000).optional()
    })
  ).optional(),
  metadata: Joi.object().optional()
});

// Payment Schema
const paymentSchema = Joi.object({
  billId: Joi.string().uuid().required(),
  amount: Joi.number().positive().required(),
  currency: Joi.string().valid('KES', 'USD', 'EUR').default('KES'),
  method: Joi.string().valid('mpesa', 'card', 'bank_transfer', 'insurance', 'cash').required(),
  phoneNumber: Joi.string().pattern(/^254[0-9]{9}$/).optional(),
  notes: Joi.string().max(500).optional()
});

// Validation middleware factory
function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
      allowUnknown: false
    });

    if (error) {
      const errorMessages = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        resourceType: 'OperationOutcome',
        issue: errorMessages.map(err => ({
          severity: 'error',
          code: 'invalid',
          diagnostics: err.message,
          expression: [err.field]
        }))
      });
    }

    // Replace body with validated/sanitized value
    req.body = value;
    next();
  };
}

// Export schemas and middleware
module.exports = {
  validate,
  schemas: {
    bundle: bundleSchema,
    patient: patientSchema,
    condition: conditionSchema,
    observation: observationSchema,
    clinicalCase: clinicalCaseSchema,
    clinicalEvent: clinicalEventSchema,
    payment: paymentSchema
  }
};
