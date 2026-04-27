/**
 * ORIGIN Health Brand Constants
 * 
 * Selected Positioning:
 * - Visual: Minimalist "O" (DNA + Circuit)
 * - Messaging: Patient-First (Universal, Free Forever)
 * 
 * Based on:
 * - Video: HIE (Health Information Exchange) architecture
 * - Code: FHIR + SNOMED CT + Clinical Event Chain
 * - Model: WhatsApp (Free for patients, revenue from transactions)
 */

export const BRAND = {
  // Core Identity
  name: 'ORIGIN',
  fullName: 'ORIGIN Health',
  legalName: 'ORIGIN Health Technologies Ltd',
  
  // Taglines by Context
  taglines: {
    primary: 'Universal Health Platform',           // Homepage hero
    patient: 'Your Health, Connected',              // Patient-facing
    patientSub: 'Free. Forever. For Everyone.',     // Under patient tagline
    hospital: 'Kenya\'s FHIR-Native Health Exchange', // Hospital pitch
    hospitalSub: 'Semantic Interoperability Layer',   // Technical
    government: 'National Health Interoperability', // SHA pitch
    mission: 'One Patient. One Record. Every Hospital.', // Universal
  },
  
  // Messaging Pillars
  messaging: {
    // From video: Semantic + Syntactic standards
    semantic: 'Where health data finds meaning',
    syntactic: 'FHIR-native. SNOMED CT-enabled.',
    interoperability: 'Bridging siloed systems',
    
    // From code: Trust Layer
    trust: 'Clinical Event Chain with cryptographic integrity',
    verification: 'Every diagnosis linked to evidence',
    
    // From revenue model: WhatsApp-style
    free: 'Free for patients. Always.',
    revenue: 'Revenue from 1.5% transaction fees',
    sustainable: 'Self-sustaining without subscriptions',
  },
  
  // Value Propositions by Audience
  valueProps: {
    patients: [
      'One health ID works at every hospital',
      'No more carrying paper records',
      'Your data, your control, your privacy',
      'Completely free. No hidden fees.',
      'Share records with any doctor instantly'
    ],
    hospitals: [
      'FHIR R4 compliant out of the box',
      'SNOMED CT terminology standard',
      '1.5% transaction fee (vs 3-5% typical)',
      'Zero integration cost',
      'Trust scoring for clinical confidence'
    ],
    government: [
      'Aligns with SHA digital health mandate',
      'HIE architecture (recommended by WHO)',
      'Kenya-owned health data infrastructure',
      'Regulatory compliant (Data Protection Act)',
      'Scales to national level'
    ]
  },
  
  // URLs & Contact
  urls: {
    website: 'https://origin.health',
    api: 'https://api.origin.health',
    fhir: 'https://api.origin.health/fhir',
    support: 'https://support.origin.health',
    docs: 'https://docs.origin.health',
  },
  
  contact: {
    email: 'hello@origin.health',
    support: 'support@origin.health',
    phone: '+254 700 000 000',
    address: 'Nairobi, Kenya'
  },
  
  // Social Proof
  stats: {
    hospitalsConnected: '2+',
    patientsServed: '10,000+',
    recordsExchanged: '50,000+',
    fhirCompliant: 'R4',
    uptime: '99.9%',
    dataProtection: 'SHA Compliant'
  },
  
  // Technical Standards (from video)
  standards: {
    fhir: 'HL7 FHIR R4',
    snomed: 'SNOMED CT',
    loinc: 'LOINC',
    dicom: 'DICOM',
    hl7v2: 'HL7 v2 (legacy support)',
    openhie: 'OpenHIE Architecture'
  }
};

// Quick access aliases
export const TAGLINE = BRAND.taglines.mission;
export const PATIENT_TAGLINE = BRAND.taglines.patient;
export const HOSPITAL_TAGLINE = BRAND.taglines.hospital;

export default BRAND;
