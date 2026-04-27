/**
 * FHIR (Fast Healthcare Interoperability Resources) Service
 * Enables ORIGIN to export/import data in FHIR R4 format
 * Supports semantic interoperability with other healthcare systems
 */

import { v4 as uuidv4 } from 'uuid';

// SNOMED CT Terminology Codes (Common clinical concepts)
export const SNOMED_CODES = {
  // Conditions
  'hypertension': { code: '38341003', display: 'Hypertension' },
  'diabetes': { code: '44054006', display: 'Diabetes mellitus' },
  'asthma': { code: '195967001', display: 'Asthma' },
  'hiv': { code: '86406008', display: 'Human immunodeficiency virus infection' },
  'malaria': { code: '61462000', display: 'Malaria' },
  'tuberculosis': { code: '56717001', display: 'Tuberculosis' },
  'pneumonia': { code: '233604007', display: 'Pneumonia' },
  'cancer': { code: '363346000', display: 'Malignant neoplastic disease' },
  'heart_disease': { code: '56265001', display: 'Heart disease' },
  'stroke': { code: '230690007', display: 'Cerebrovascular accident' },
  
  // Allergies
  'penicillin_allergy': { code: '91936007', display: 'Allergy to penicillin' },
  'sulfa_allergy': { code: '256299009', display: 'Sulfonamide allergy' },
  'latex_allergy': { code: '300916003', display: 'Latex allergy' },
  
  // Observations
  'blood_pressure': { code: '75367002', display: 'Blood pressure' },
  'heart_rate': { code: '364075005', display: 'Heart rate' },
  'temperature': { code: '56342008', display: 'Body temperature' },
  'respiratory_rate': { code: '86290005', display: 'Respiratory rate' },
  'oxygen_saturation': { code: '442476006', display: 'Arterial oxygen saturation' },
  'weight': { code: '27113001', display: 'Body weight' },
  'height': { code: '50373000', display: 'Body height' },
  'bmi': { code: '60621009', display: 'Body mass index' },
  
  // Lab tests
  'cbc': { code: '43789009', display: 'Complete blood count' },
  'hiv_test': { code: '31509003', display: 'Human immunodeficiency virus antigen test' },
  'malaria_test': { code: '385432009', display: 'Malaria test' },
  'blood_glucose': { code: '33747003', display: 'Blood glucose' },
  'hemoglobin': { code: '303169002', display: 'Hemoglobin' },
  
  // Medications
  'metformin': { code: '372567009', display: 'Metformin' },
  'amoxicillin': { code: '372687004', display: 'Amoxicillin' },
  'paracetamol': { code: '387517005', display: 'Paracetamol' },
  'artemether_lumefantrine': { code: '770753008', display: 'Artemether/lumefantrin' }
};

// LOINC Codes for common observations
export const LOINC_CODES = {
  'systolic_bp': '8480-6',
  'diastolic_bp': '8462-4',
  'heart_rate': '8867-4',
  'temperature': '8310-5',
  'respiratory_rate': '9279-1',
  'oxygen_saturation': '2708-6',
  'weight': '3141-9',
  'height': '8302-2',
  'bmi': '39156-5',
  'glucose': '2339-0',
  'hemoglobin': '718-7',
  'hiv_test': '75622-1',
  'malaria_test': '35449-1'
};

// Map ORIGIN event types to FHIR resource types
const EVENT_TYPE_TO_FHIR = {
  'observation': 'Observation',
  'diagnosis': 'Condition',
  'test_ordered': 'ServiceRequest',
  'result': 'Observation',
  'medication': 'MedicationRequest',
  'procedure': 'Procedure',
  'allergy': 'AllergyIntolerance',
  'immunization': 'Immunization'
};

/**
 * Generate FHIR-compliant Patient resource
 */
export function generatePatientFHIR(patientData) {
  return {
    resourceType: 'Patient',
    id: patientData.healthId || uuidv4(),
    identifier: [
      {
        system: 'https://origin.health/health-id',
        value: patientData.healthId,
        type: {
          coding: [{
            system: 'http://terminology.hl7.org/CodeSystem/v2-0203',
            code: 'MR',
            display: 'Medical Record Number'
          }]
        }
      }
    ],
    active: true,
    name: [{
      use: 'official',
      text: patientData.name,
      family: patientData.name?.split(' ').slice(-1)[0] || '',
      given: patientData.name?.split(' ').slice(0, -1) || []
    }],
    telecom: patientData.phone ? [{
      system: 'phone',
      value: patientData.phone,
      use: 'mobile'
    }] : [],
    gender: mapGenderToFHIR(patientData.gender),
    birthDate: patientData.dateOfBirth,
    address: patientData.address ? [{
      text: patientData.address,
      country: 'KE'
    }] : [],
    contact: patientData.emergencyContact ? [{
      relationship: [{
        coding: [{
          system: 'http://terminology.hl7.org/CodeSystem/v2-0131',
          code: 'C',
          display: 'Emergency Contact'
        }]
      }],
      name: {
        text: patientData.emergencyContact.name
      },
      telecom: [{
        system: 'phone',
        value: patientData.emergencyContact.phone
      }]
    }] : []
  };
}

/**
 * Generate FHIR Condition resource from clinical event
 */
export function generateConditionFHIR(event, patientId, hospitalId) {
  const snomedMatch = findSnomedCode(event.clinicalNote);
  
  return {
    resourceType: 'Condition',
    id: `condition-${event.id}`,
    clinicalStatus: {
      coding: [{
        system: 'http://terminology.hl7.org/CodeSystem/condition-clinical',
        code: event.event_type === 'diagnosis' ? 'active' : 'provisional'
      }]
    },
    verificationStatus: {
      coding: [{
        system: 'http://terminology.hl7.org/CodeSystem/condition-ver-status',
        code: mapTrustToVerificationStatus(event.trust_score)
      }]
    },
    code: {
      coding: snomedMatch ? [{
        system: 'http://snomed.info/sct',
        code: snomedMatch.code,
        display: snomedMatch.display
      }] : [],
      text: event.clinicalNote
    },
    subject: {
      reference: `Patient/${patientId}`
    },
    encounter: hospitalId ? {
      reference: `Encounter/${hospitalId}`
    } : undefined,
    onsetDateTime: event.createdAt,
    recordedDate: event.createdAt,
    note: event.reasoning ? [{
      text: event.reasoning
    }] : [],
    evidence: event.evidence?.map(ev => ({
      code: {
        text: ev.evidence_type
      },
      detail: ev.file_url ? [{
        reference: `DocumentReference/${ev.id}`
      }] : []
    })) || []
  };
}

/**
 * Generate FHIR Observation resource
 */
export function generateObservationFHIR(event, patientId, hospitalId) {
  const snomedMatch = findSnomedCode(event.clinicalNote);
  
  return {
    resourceType: 'Observation',
    id: `obs-${event.id}`,
    status: 'final',
    category: [{
      coding: [{
        system: 'http://terminology.hl7.org/CodeSystem/observation-category',
        code: 'exam',
        display: 'Examination'
      }]
    }],
    code: {
      coding: snomedMatch ? [{
        system: 'http://snomed.info/sct',
        code: snomedMatch.code,
        display: snomedMatch.display
      }] : [],
      text: event.clinicalNote
    },
    subject: {
      reference: `Patient/${patientId}`
    },
    encounter: hospitalId ? {
      reference: `Encounter/${hospitalId}`
    } : undefined,
    effectiveDateTime: event.createdAt,
    issued: event.createdAt,
    valueString: event.result_data ? JSON.stringify(event.result_data) : event.clinicalNote,
    note: event.reasoning ? [{
      text: event.reasoning
    }] : []
  };
}

/**
 * Generate FHIR ServiceRequest for ordered tests
 */
export function generateServiceRequestFHIR(event, patientId, hospitalId) {
  return {
    resourceType: 'ServiceRequest',
    id: `sr-${event.id}`,
    status: 'active',
    intent: 'order',
    priority: 'routine',
    code: {
      text: event.clinicalNote,
      coding: findSnomedCode(event.clinicalNote) ? [{
        system: 'http://snomed.info/sct',
        ...findSnomedCode(event.clinicalNote)
      }] : []
    },
    subject: {
      reference: `Patient/${patientId}`
    },
    encounter: hospitalId ? {
      reference: `Encounter/${hospitalId}`
    } : undefined,
    authoredOn: event.createdAt,
    requester: event.created_by ? {
      reference: `Practitioner/${event.created_by}`
    } : undefined,
    reasonCode: event.parent_event_id ? [{
      text: `Related to event ${event.parent_event_id}`
    }] : []
  };
}

/**
 * Generate complete FHIR Bundle from clinical case
 */
export function generateFHIRBundle(clinicalCase, patientData) {
  const bundleId = `bundle-${uuidv4()}`;
  const patientId = patientData.healthId || patientData.id;
  
  const entries = [];
  
  // Add Patient resource
  entries.push({
    fullUrl: `urn:uuid:patient-${patientId}`,
    resource: generatePatientFHIR(patientData),
    request: {
      method: 'PUT',
      url: `Patient/${patientId}`
    }
  });
  
  // Add Encounter for the case
  if (clinicalCase.hospitalId) {
    entries.push({
      fullUrl: `urn:uuid:encounter-${clinicalCase.id}`,
      resource: {
        resourceType: 'Encounter',
        id: clinicalCase.id,
        status: 'finished',
        class: {
          system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode',
          code: 'AMB',
          display: 'ambulatory'
        },
        type: [{
          text: clinicalCase.title
        }],
        subject: {
          reference: `Patient/${patientId}`
        },
        period: {
          start: clinicalCase.createdAt,
          end: clinicalCase.updatedAt || clinicalCase.createdAt
        },
        reasonCode: [{
          text: clinicalCase.title
        }]
      },
      request: {
        method: 'PUT',
        url: `Encounter/${clinicalCase.id}`
      }
    });
  }
  
  // Add each clinical event
  clinicalCase.events?.forEach(event => {
    const fhirType = EVENT_TYPE_TO_FHIR[event.event_type] || 'Observation';
    let resource;
    
    switch(fhirType) {
      case 'Condition':
        resource = generateConditionFHIR(event, patientId, clinicalCase.hospitalId);
        break;
      case 'ServiceRequest':
        resource = generateServiceRequestFHIR(event, patientId, clinicalCase.hospitalId);
        break;
      case 'Observation':
      default:
        resource = generateObservationFHIR(event, patientId, clinicalCase.hospitalId);
        break;
    }
    
    entries.push({
      fullUrl: `urn:uuid:${resource.resourceType.toLowerCase()}-${event.id}`,
      resource,
      request: {
        method: 'PUT',
        url: `${resource.resourceType}/${resource.id}`
      }
    });
  });
  
  return {
    resourceType: 'Bundle',
    id: bundleId,
    meta: {
      versionId: '1',
      lastUpdated: new Date().toISOString()
    },
    type: 'collection',
    timestamp: new Date().toISOString(),
    entry: entries
  };
}

/**
 * Export multiple cases to FHIR Bundle
 */
export function exportMultipleCasesToFHIR(cases, patientData) {
  const allEntries = [];
  const patientId = patientData.healthId || patientData.id;
  
  // Add Patient once
  allEntries.push({
    fullUrl: `urn:uuid:patient-${patientId}`,
    resource: generatePatientFHIR(patientData),
    request: {
      method: 'PUT',
      url: `Patient/${patientId}`
    }
  });
  
  // Add all cases and events
  cases.forEach(clinicalCase => {
    if (clinicalCase.hospitalId) {
      allEntries.push({
        fullUrl: `urn:uuid:encounter-${clinicalCase.id}`,
        resource: {
          resourceType: 'Encounter',
          id: clinicalCase.id,
          status: 'finished',
          class: {
            system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode',
            code: 'AMB'
          },
          type: [{ text: clinicalCase.title }],
          subject: { reference: `Patient/${patientId}` },
          period: {
            start: clinicalCase.createdAt,
            end: clinicalCase.updatedAt || clinicalCase.createdAt
          }
        },
        request: {
          method: 'PUT',
          url: `Encounter/${clinicalCase.id}`
        }
      });
    }
    
    clinicalCase.events?.forEach(event => {
      const fhirType = EVENT_TYPE_TO_FHIR[event.event_type] || 'Observation';
      let resource;
      
      switch(fhirType) {
        case 'Condition':
          resource = generateConditionFHIR(event, patientId, clinicalCase.hospitalId);
          break;
        case 'ServiceRequest':
          resource = generateServiceRequestFHIR(event, patientId, clinicalCase.hospitalId);
          break;
        default:
          resource = generateObservationFHIR(event, patientId, clinicalCase.hospitalId);
      }
      
      allEntries.push({
        fullUrl: `urn:uuid:${resource.resourceType.toLowerCase()}-${event.id}`,
        resource,
        request: {
          method: 'PUT',
          url: `${resource.resourceType}/${resource.id}`
        }
      });
    });
  });
  
  return {
    resourceType: 'Bundle',
    id: `complete-record-${uuidv4()}`,
    meta: {
      versionId: '1',
      lastUpdated: new Date().toISOString()
    },
    type: 'collection',
    timestamp: new Date().toISOString(),
    entry: allEntries
  };
}

// Helper functions
function mapGenderToFHIR(gender) {
  const map = {
    'male': 'male',
    'female': 'female',
    'other': 'other',
    'unknown': 'unknown',
    'm': 'male',
    'f': 'female'
  };
  return map[gender?.toLowerCase()] || 'unknown';
}

function mapTrustToVerificationStatus(trustScore) {
  if (trustScore >= 80) return 'confirmed';
  if (trustScore >= 50) return 'provisional';
  return 'unconfirmed';
}

function findSnomedCode(text) {
  if (!text) return null;
  const lowerText = text.toLowerCase();
  
  for (const [key, value] of Object.entries(SNOMED_CODES)) {
    if (lowerText.includes(key.replace('_', ' '))) {
      return value;
    }
  }
  return null;
}

/**
 * Validate FHIR Bundle structure
 */
export function validateFHIRBundle(bundle) {
  const errors = [];
  
  if (!bundle.resourceType || bundle.resourceType !== 'Bundle') {
    errors.push('Invalid resourceType: must be "Bundle"');
  }
  
  if (!bundle.entry || !Array.isArray(bundle.entry)) {
    errors.push('Missing or invalid entry array');
  }
  
  if (!['document', 'message', 'transaction', 'transaction-response', 
        'batch', 'batch-response', 'history', 'searchset', 'collection'].includes(bundle.type)) {
    errors.push('Invalid bundle type');
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Download FHIR Bundle as JSON file
 */
export function downloadFHIRBundle(bundle, filename = 'origin-health-record.json') {
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/fhir+json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const fhirService = {
  generatePatientFHIR,
  generateConditionFHIR,
  generateObservationFHIR,
  generateServiceRequestFHIR,
  generateFHIRBundle,
  exportMultipleCasesToFHIR,
  validateFHIRBundle,
  downloadFHIRBundle,
  SNOMED_CODES,
  LOINC_CODES
};

export default fhirService;
