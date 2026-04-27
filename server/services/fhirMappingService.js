/**
 * FHIR Mapping Service
 * Converts lab/clinic data to HL7 FHIR R4 format
 * Compliant with DHA (Digital Health Agency) 2026 requirements
 * Uses Ke-NHDD (Kenya National Health Data Dictionary)
 */

const { v4: uuidv4 } = require('uuid');

/**
 * Maps lab result to FHIR Observation resource
 * @param {Object} labData - Raw lab data from partner
 * @returns {Object} FHIR Observation resource
 */
function mapLabResultToObservation(labData) {
  // Validate required fields
  if (!labData.patientUPI || !labData.testCode || !labData.value === undefined) {
    throw new Error('Missing required fields: patientUPI, testCode, value');
  }

  // Map LOINC code (if not already LOINC, use mapping table)
  const loincCode = mapToLoinc(labData.testCode, labData.testName);
  
  // Map unit to UCUM (Unified Code for Units of Measure)
  const ucumUnit = mapToUcum(labData.unit);

  const observation = {
    resourceType: 'Observation',
    id: `obs-${uuidv4()}`,
    status: labData.status || 'final',
    category: [{
      coding: [{
        system: 'http://terminology.hl7.org/CodeSystem/observation-category',
        code: 'laboratory',
        display: 'Laboratory'
      }]
    }],
    code: {
      coding: [{
        system: 'http://loinc.org',
        code: loincCode.code,
        display: loincCode.display
      }],
      text: labData.testName || loincCode.display
    },
    subject: {
      identifier: {
        system: 'https://health.go.ke/upi',
        value: labData.patientUPI
      },
      display: labData.patientName || null
    },
    effectiveDateTime: labData.testDate || new Date().toISOString(),
    issued: new Date().toISOString(),
    valueQuantity: {
      value: parseFloat(labData.value),
      unit: ucumUnit.unit,
      system: 'http://unitsofmeasure.org',
      code: ucumUnit.code
    },
    referenceRange: labData.referenceRange ? [{
      low: labData.referenceRange.low ? {
        value: parseFloat(labData.referenceRange.low),
        unit: ucumUnit.unit
      } : undefined,
      high: labData.referenceRange.high ? {
        value: parseFloat(labData.referenceRange.high),
        unit: ucumUnit.unit
      } : undefined,
      text: labData.referenceRange.text
    }] : undefined,
    performer: labData.labId ? [{
      identifier: {
        system: 'https://origin.health/lab-id',
        value: labData.labId
      },
      display: labData.labName || null
    }] : undefined,
    meta: {
      versionId: '1',
      lastUpdated: new Date().toISOString(),
      source: labData.sourceSystem || 'origin-lab-integration'
    }
  };

  // Remove undefined values
  return cleanUndefined(observation);
}

/**
 * Maps diagnosis to FHIR Condition resource
 * @param {Object} diagnosisData 
 * @returns {Object} FHIR Condition resource
 */
function mapDiagnosisToCondition(diagnosisData) {
  const icdCode = mapToIcd11(diagnosisData.diagnosisCode, diagnosisData.diagnosisName);

  return {
    resourceType: 'Condition',
    id: `cond-${uuidv4()}`,
    clinicalStatus: {
      coding: [{
        system: 'http://terminology.hl7.org/CodeSystem/condition-clinical',
        code: diagnosisData.status || 'active',
        display: diagnosisData.status || 'Active'
      }]
    },
    code: {
      coding: [{
        system: 'http://id.who.int/icd/release/11/2024',
        code: icdCode.code,
        display: icdCode.display
      }],
      text: diagnosisData.diagnosisName || icdCode.display
    },
    subject: {
      identifier: {
        system: 'https://health.go.ke/upi',
        value: diagnosisData.patientUPI
      }
    },
    onsetDateTime: diagnosisData.onsetDate || null,
    recordedDate: diagnosisData.recordedDate || new Date().toISOString(),
    recorder: diagnosisData.doctorId ? {
      identifier: {
        system: 'https://origin.health/provider-id',
        value: diagnosisData.doctorId
      },
      display: diagnosisData.doctorName || null
    } : undefined,
    meta: {
      versionId: '1',
      lastUpdated: new Date().toISOString()
    }
  };
}

/**
 * Maps patient demographics to FHIR Patient resource
 * @param {Object} patientData 
 * @returns {Object} FHIR Patient resource
 */
function mapToFhirPatient(patientData) {
  return {
    resourceType: 'Patient',
    id: `pat-${patientData.upi || uuidv4()}`,
    identifier: [{
      use: 'official',
      system: 'https://health.go.ke/upi',
      value: patientData.upi,
      assigner: {
        display: 'Kenya Ministry of Health'
      }
    }],
    name: [{
      use: 'official',
      family: patientData.lastName,
      given: [patientData.firstName, patientData.middleName].filter(Boolean)
    }],
    gender: mapGender(patientData.gender),
    birthDate: patientData.dateOfBirth,
    telecom: patientData.phone ? [{
      system: 'phone',
      value: patientData.phone,
      use: 'mobile'
    }] : undefined,
    address: patientData.address ? [{
      city: patientData.address.city,
      district: patientData.address.district,
      state: patientData.address.county,
      country: 'KE'
    }] : undefined,
    meta: {
      versionId: '1',
      lastUpdated: new Date().toISOString()
    }
  };
}

/**
 * Maps internal test codes to LOINC
 * @param {string} internalCode 
 * @param {string} testName 
 * @returns {Object} LOINC code and display
 */
function mapToLoinc(internalCode, testName) {
  // Common lab tests mapping
  const loincMap = {
    // Complete Blood Count
    'CBC': { code: '58410-2', display: 'CBC panel - Blood' },
    'WBC': { code: '26464-8', display: 'Leukocytes [#/volume] in Blood' },
    'RBC': { code: '26453-1', display: 'Erythrocytes [#/volume] in Blood' },
    'HGB': { code: '718-7', display: 'Hemoglobin [Mass/volume] in Blood' },
    'HCT': { code: '4544-3', display: 'Hematocrit [Volume Fraction] of Blood' },
    'PLT': { code: '26515-7', display: 'Platelets [#/volume] in Blood' },
    
    // Chemistry
    'GLUCOSE': { code: '2339-0', display: 'Glucose [Mass/volume] in Blood' },
    'HBA1C': { code: '4548-4', display: 'Hemoglobin A1c/Hemoglobin.total in Blood' },
    'CREATININE': { code: '2160-0', display: 'Creatinine [Mass/volume] in Serum' },
    'UREA': { code: '22665-8', display: 'Urea [Mass/volume] in Blood' },
    'SODIUM': { code: '2951-2', display: 'Sodium [Moles/volume] in Serum' },
    'POTASSIUM': { code: '2823-3', display: 'Potassium [Moles/volume] in Serum' },
    
    // Lipids
    'CHOLESTEROL': { code: '2093-3', display: 'Cholesterol [Mass/volume] in Serum' },
    'HDL': { code: '2085-9', display: 'Cholesterol in HDL [Mass/volume] in Serum' },
    'LDL': { code: '13457-7', display: 'Cholesterol in LDL [Mass/volume] in Serum' },
    'TRIGLYCERIDES': { code: '2571-8', display: 'Triglyceride [Mass/volume] in Serum' },
    
    // Liver Function
    'ALT': { code: '1742-6', display: 'Alanine aminotransferase [Enzymatic activity/volume] in Serum' },
    'AST': { code: '1920-8', display: 'Aspartate aminotransferase [Enzymatic activity/volume] in Serum' },
    'BILIRUBIN': { code: '1975-2', display: 'Bilirubin.total [Mass/volume] in Serum' },
    
    // Infectious Disease
    'HIV_AB': { code: '75622-1', display: 'HIV 1+2 Ab [Presence] in Serum' },
    'MALARIA': { code: '95826-1', display: 'Plasmodium sp Ag [Presence] in Blood' },
    'TB_GeneXpert': { code: '906-3', display: 'Mycobacterium tuberculosis complex DNA [Presence] in Sputum' },
    
    // Urinalysis
    'URINE_GLUCOSE': { code: '25428-4', display: 'Glucose [Presence] in Urine' },
    'URINE_PROTEIN': { code: '2887-8', display: 'Protein [Presence] in Urine' },
    'URINE_BLOOD': { code: '25785-6', display: 'Hemoglobin [Presence] in Urine' }
  };

  // Try exact match first
  if (loincMap[internalCode?.toUpperCase()]) {
    return loincMap[internalCode.toUpperCase()];
  }

  // Try fuzzy match by name
  const normalizedName = testName?.toLowerCase() || '';
  for (const [key, value] of Object.entries(loincMap)) {
    if (normalizedName.includes(value.display.toLowerCase()) ||
        normalizedName.includes(key.toLowerCase())) {
      return value;
    }
  }

  // Default: return as local code if no LOINC match
  return {
    code: internalCode,
    display: testName || internalCode,
    system: 'https://origin.health/local-codes'
  };
}

/**
 * Maps diagnosis to ICD-11
 * @param {string} internalCode 
 * @param {string} diagnosisName 
 * @returns {Object} ICD-11 code and display
 */
function mapToIcd11(internalCode, diagnosisName) {
  const icdMap = {
    'MALARIA': { code: '1F40', display: 'Malaria' },
    'TYPHOID': { code: '1A07.0', display: 'Typhoid fever' },
    'HYPERTENSION': { code: 'BA00', display: 'Essential hypertension' },
    'DIABETES_T2': { code: '5A11', display: 'Type 2 diabetes mellitus' },
    'DIABETES_T1': { code: '5A10', display: 'Type 1 diabetes mellitus' },
    'HIV': { code: '1C62', display: 'HIV infection' },
    'TB': { code: '1B12', display: 'Tuberculosis' },
    'PNEUMONIA': { code: 'CA40', display: 'Pneumonia' },
    'ASTHMA': { code: 'CA23', display: 'Asthma' },
    'BRONCHIECTASIS': { code: 'CA25', display: 'Bronchiectasis' },
    'ANEMIA': { code: '3A00', display: 'Anaemia' },
    'UTI': { code: 'GC70', display: 'Urinary tract infection' }
  };

  if (icdMap[internalCode?.toUpperCase()]) {
    return icdMap[internalCode.toUpperCase()];
  }

  const normalizedName = diagnosisName?.toLowerCase() || '';
  for (const [, value] of Object.entries(icdMap)) {
    if (normalizedName.includes(value.display.toLowerCase())) {
      return value;
    }
  }

  return {
    code: internalCode || 'UNKNOWN',
    display: diagnosisName || 'Unknown diagnosis'
  };
}

/**
 * Maps units to UCUM (Unified Code for Units of Measure)
 * @param {string} unit 
 * @returns {Object} UCUM unit and code
 */
function mapToUcum(unit) {
  const ucumMap = {
    'g/dL': { unit: 'g/dL', code: 'g/dL' },
    'mg/dL': { unit: 'mg/dL', code: 'mg/dL' },
    'mmol/L': { unit: 'mmol/L', code: 'mmol/L' },
    'U/L': { unit: 'U/L', code: 'U/L' },
    '10^3/uL': { unit: '10*3/uL', code: '10*3/uL' },
    '10^6/uL': { unit: '10*6/uL', code: '10*6/uL' },
    '%': { unit: '%', code: '%' },
    'mmHg': { unit: 'mm[Hg]', code: 'mm[Hg]' },
    'bpm': { unit: '/min', code: '/min' },
    'celsius': { unit: 'Cel', code: 'Cel' },
    'kg': { unit: 'kg', code: 'kg' },
    'm': { unit: 'm', code: 'm' },
    'cm': { unit: 'cm', code: 'cm' }
  };

  if (!unit) return { unit: '', code: '' };
  
  const normalized = unit.toLowerCase().trim();
  
  // Direct match
  if (ucumMap[unit]) {
    return ucumMap[unit];
  }

  // Common variations
  if (normalized.includes('cell') || normalized.includes('10^3')) {
    return { unit: '10*3/uL', code: '10*3/uL' };
  }
  if (normalized.includes('percent') || normalized === '%') {
    return { unit: '%', code: '%' };
  }
  if (normalized.includes('mmhg') || normalized.includes('mm hg')) {
    return { unit: 'mm[Hg]', code: 'mm[Hg]' };
  }
  if (normalized.includes('celsius') || normalized === 'c' || normalized === '°c') {
    return { unit: 'Cel', code: 'Cel' };
  }

  // Default: return as-is
  return { unit: unit, code: unit };
}

/**
 * Maps gender to FHIR standard
 * @param {string} gender 
 * @returns {string} FHIR gender code
 */
function mapGender(gender) {
  const map = {
    'male': 'male',
    'm': 'male',
    'female': 'female',
    'f': 'female',
    'other': 'other',
    'unknown': 'unknown'
  };
  return map[gender?.toLowerCase()] || 'unknown';
}

/**
 * Removes undefined values from object
 * @param {Object} obj 
 * @returns {Object} Cleaned object
 */
function cleanUndefined(obj) {
  if (Array.isArray(obj)) {
    return obj.map(cleanUndefined).filter(v => v !== undefined);
  }
  if (obj && typeof obj === 'object') {
    return Object.fromEntries(
      Object.entries(obj)
        .map(([k, v]) => [k, cleanUndefined(v)])
        .filter(([_, v]) => v !== undefined && v !== null)
    );
  }
  return obj;
}

module.exports = {
  mapLabResultToObservation,
  mapDiagnosisToCondition,
  mapToFhirPatient,
  mapToLoinc,
  mapToIcd11,
  mapToUcum
};
