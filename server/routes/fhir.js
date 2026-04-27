/**
 * FHIR API Routes
 * Implements HL7 FHIR R4 standard for health data exchange
 * Enables semantic interoperability with external healthcare systems
 */

const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { validate, schemas } = require('../middleware/validation');
const { fhirLimiter } = require('../middleware/rateLimiter');

// Apply FHIR rate limiting to all routes
router.use(fhirLimiter);

// SNOMED CT Common Codes
const SNOMED_CODES = {
  'hypertension': { code: '38341003', display: 'Hypertension' },
  'diabetes': { code: '44054006', display: 'Diabetes mellitus' },
  'asthma': { code: '195967001', display: 'Asthma' },
  'malaria': { code: '61462000', display: 'Malaria' },
  'tuberculosis': { code: '56717001', display: 'Tuberculosis' },
  'pneumonia': { code: '233604007', display: 'Pneumonia' }
};

/**
 * @route GET /api/fhir/metadata
 * @desc Get FHIR server capability statement
 * @access Public
 */
router.get('/metadata', (req, res) => {
  const capabilityStatement = {
    resourceType: 'CapabilityStatement',
    id: 'origin-fhir-server',
    url: `${req.protocol}://${req.get('host')}/api/fhir/metadata`,
    version: '1.0.0',
    name: 'ORIGIN Health FHIR Server',
    status: 'active',
    experimental: false,
    date: new Date().toISOString(),
    publisher: 'ORIGIN Health',
    kind: 'instance',
    software: {
      name: 'ORIGIN Health Platform',
      version: '1.0.0'
    },
    implementation: {
      description: 'ORIGIN Health FHIR API Server',
      url: `${req.protocol}://${req.get('host')}/api/fhir`
    },
    fhirVersion: '4.0.1',
    format: ['json', 'xml'],
    rest: [{
      mode: 'server',
      security: {
        cors: true,
        service: [{
          coding: [{
            system: 'http://terminology.hl7.org/CodeSystem/restful-security-service',
            code: 'SMART-on-FHIR'
          }]
        }]
      },
      resource: [
        {
          type: 'Patient',
          supportedProfile: ['http://hl7.org/fhir/StructureDefinition/Patient'],
          interaction: [
            { code: 'read' },
            { code: 'create' },
            { code: 'update' },
            { code: 'search-type' }
          ],
          searchParam: [
            { name: '_id', type: 'token' },
            { name: 'identifier', type: 'token' },
            { name: 'name', type: 'string' },
            { name: 'birthdate', type: 'date' }
          ]
        },
        {
          type: 'Condition',
          interaction: [
            { code: 'read' },
            { code: 'create' },
            { code: 'update' },
            { code: 'search-type' }
          ],
          searchParam: [
            { name: 'patient', type: 'reference' },
            { name: 'clinical-status', type: 'token' }
          ]
        },
        {
          type: 'Observation',
          interaction: [
            { code: 'read' },
            { code: 'create' },
            { code: 'search-type' }
          ]
        },
        {
          type: 'Bundle',
          interaction: [
            { code: 'read' },
            { code: 'create' }
          ]
        }
      ]
    }]
  };
  
  res.json(capabilityStatement);
});

/**
 * @route POST /api/fhir/Patient
 * @desc Create a new patient or update existing
 * @access Private
 */
router.post('/Patient', validate(schemas.patient), async (req, res) => {
  try {
    const patientData = req.body;
    
    // Validate required fields
    if (!patientData.name || !patientData.name[0]) {
      return res.status(400).json({
        resourceType: 'OperationOutcome',
        issue: [{
          severity: 'error',
          code: 'required',
          diagnostics: 'Patient name is required'
        }]
      });
    }
    
    // Generate ORIGIN Health ID
    const healthId = `ORIGIN-KE-${Math.floor(100000000 + Math.random() * 900000000)}`;
    
    // Store in database (placeholder for actual DB logic)
    const patient = {
      resourceType: 'Patient',
      id: uuidv4(),
      identifier: [
        {
          system: 'https://origin.health/health-id',
          value: healthId
        },
        ...(patientData.identifier || [])
      ],
      ...patientData,
      meta: {
        versionId: '1',
        lastUpdated: new Date().toISOString()
      }
    };
    
    res.status(201).json(patient);
  } catch (error) {
    console.error('Error creating patient:', error);
    res.status(500).json({
      resourceType: 'OperationOutcome',
      issue: [{
        severity: 'error',
        code: 'exception',
        diagnostics: error.message
      }]
    });
  }
});

/**
 * @route GET /api/fhir/Patient/:id
 * @desc Get patient by ID
 * @access Private
 */
router.get('/Patient/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Query database (placeholder)
    // const patient = await db.query('SELECT * FROM patients WHERE id = $1', [id]);
    
    // Return mock data for now
    const patient = {
      resourceType: 'Patient',
      id: id,
      identifier: [{
        system: 'https://origin.health/health-id',
        value: 'ORIGIN-KE-123456789'
      }],
      active: true,
      name: [{
        use: 'official',
        family: 'Otieno',
        given: ['Brian']
      }],
      gender: 'male',
      birthDate: '1992-06-15'
    };
    
    res.json(patient);
  } catch (error) {
    res.status(500).json({
      resourceType: 'OperationOutcome',
      issue: [{
        severity: 'error',
        code: 'exception',
        diagnostics: error.message
      }]
    });
  }
});

/**
 * @route POST /api/fhir/Condition
 * @desc Create a clinical condition
 * @access Private
 */
router.post('/Condition', validate(schemas.condition), async (req, res) => {
  try {
    const conditionData = req.body;
    
    const condition = {
      resourceType: 'Condition',
      id: uuidv4(),
      ...conditionData,
      meta: {
        versionId: '1',
        lastUpdated: new Date().toISOString()
      }
    };
    
    res.status(201).json(condition);
  } catch (error) {
    res.status(500).json({
      resourceType: 'OperationOutcome',
      issue: [{
        severity: 'error',
        code: 'exception',
        diagnostics: error.message
      }]
    });
  }
});

/**
 * @route POST /api/fhir/Observation
 * @desc Create an observation
 * @access Private
 */
router.post('/Observation', validate(schemas.observation), async (req, res) => {
  try {
    const observationData = req.body;
    
    const observation = {
      resourceType: 'Observation',
      id: uuidv4(),
      ...observationData,
      meta: {
        versionId: '1',
        lastUpdated: new Date().toISOString()
      }
    };
    
    res.status(201).json(observation);
  } catch (error) {
    res.status(500).json({
      resourceType: 'OperationOutcome',
      issue: [{
        severity: 'error',
        code: 'exception',
        diagnostics: error.message
      }]
    });
  }
});

/**
 * @route POST /api/fhir/Bundle
 * @desc Process FHIR Bundle (transaction)
 * @access Private
 */
router.post('/Bundle', validate(schemas.bundle), async (req, res) => {
  try {
    const bundle = req.body;
    
    // Validate bundle type
    if (!['transaction', 'batch', 'collection'].includes(bundle.type)) {
      return res.status(400).json({
        resourceType: 'OperationOutcome',
        issue: [{
          severity: 'error',
          code: 'invalid',
          diagnostics: 'Bundle type must be transaction, batch, or collection'
        }]
      });
    }
    
    // Process each entry
    const processedEntries = bundle.entry?.map(entry => {
      // In a real implementation, this would:
      // 1. Validate each resource
      // 2. Store in database
      // 3. Return response
      return {
        response: {
          status: '201',
          location: `${entry.resource?.resourceType}/${uuidv4()}`,
          etag: 'W/"1"',
          lastModified: new Date().toISOString()
        }
      };
    }) || [];
    
    const responseBundle = {
      resourceType: 'Bundle',
      id: uuidv4(),
      type: bundle.type === 'transaction' ? 'transaction-response' : 'batch-response',
      entry: processedEntries
    };
    
    res.status(200).json(responseBundle);
  } catch (error) {
    res.status(500).json({
      resourceType: 'OperationOutcome',
      issue: [{
        severity: 'error',
        code: 'exception',
        diagnostics: error.message
      }]
    });
  }
});

/**
 * @route GET /api/fhir/Patient/:id/$everything
 * @desc Get complete patient record (Patient $everything operation)
 * @access Private
 */
router.get('/Patient/:id/$everything', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Return a Bundle with all patient data
    const bundle = {
      resourceType: 'Bundle',
      id: uuidv4(),
      type: 'searchset',
      total: 4,
      entry: [
        {
          fullUrl: `${req.protocol}://${req.get('host')}/api/fhir/Patient/${id}`,
          resource: {
            resourceType: 'Patient',
            id: id,
            name: [{ family: 'Otieno', given: ['Brian'] }],
            gender: 'male',
            birthDate: '1992-06-15'
          }
        },
        {
          fullUrl: `${req.protocol}://${req.get('host')}/api/fhir/Condition/${uuidv4()}`,
          resource: {
            resourceType: 'Condition',
            clinicalStatus: { coding: [{ code: 'active' }] },
            code: {
              coding: [{
                system: 'http://snomed.info/sct',
                code: '38341003',
                display: 'Hypertension'
              }]
            },
            subject: { reference: `Patient/${id}` }
          }
        }
      ]
    };
    
    res.json(bundle);
  } catch (error) {
    res.status(500).json({
      resourceType: 'OperationOutcome',
      issue: [{
        severity: 'error',
        code: 'exception',
        diagnostics: error.message
      }]
    });
  }
});

/**
 * @route GET /api/fhir/terminology/$lookup
 * @desc Look up SNOMED CT or other terminology codes
 * @access Public
 */
router.get('/terminology/$lookup', (req, res) => {
  const { system, code } = req.query;
  
  if (system === 'http://snomed.info/sct' && code) {
    // Find matching SNOMED code
    const match = Object.values(SNOMED_CODES).find(c => c.code === code);
    
    if (match) {
      return res.json({
        resourceType: 'Parameters',
        parameter: [
          { name: 'name', valueString: match.display },
          { name: 'display', valueString: match.display },
          { name: 'code', valueString: match.code }
        ]
      });
    }
  }
  
  res.status(404).json({
    resourceType: 'OperationOutcome',
    issue: [{
      severity: 'error',
      code: 'not-found',
      diagnostics: 'Code not found in terminology server'
    }]
  });
});

module.exports = router;
