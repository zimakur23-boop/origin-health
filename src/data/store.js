// Patient health data store
export const patientData = {
  profile: {
    firstName: 'Brian',
    lastName: 'Otieno',
    avatar: null,
    healthId: 'ORIGIN-KE-123456789',
    bloodType: 'O+',
    dateOfBirth: '1985-03-15',
    gender: 'Male',
    phone: '+254 712 345 678',
    email: 'brian.otieno@email.com',
    address: '123 Kimathi Street, Nairobi',
    insurance: {
      provider: 'NHIF',
      scheme: 'Supreme Cover',
      memberNumber: 'NHIF-987654321',
      validUntil: '2025-12-31'
    },
    emergencyContact: {
      name: 'Sarah Otieno',
      phone: '+254 712 345 678',
      relationship: 'Spouse'
    }
  },
  healthSummary: {
    conditions: [
      { 
        id: 1, 
        name: 'Hypertension', 
        diagnosedDate: '2019-06-15', 
        status: 'Managed', 
        severity: 'Moderate',
        diagnosedBy: 'Dr. James Kimani',
        diagnosedAt: 'Nairobi Hospital',
        department: 'Cardiology',
        symptoms: ['Headaches', 'Dizziness', 'Fatigue'],
        treatmentPlan: 'Lifestyle modification + Medication',
        medications: ['Amlodipine 5mg daily'],
        lastCheckup: '2024-05-12',
        nextAppointment: '2024-08-12',
        notes: 'Blood pressure well controlled on current medication. Patient adheres to treatment plan.'
      },
      { 
        id: 2, 
        name: 'Type 2 Diabetes', 
        diagnosedDate: '2020-11-03', 
        status: 'Managed', 
        severity: 'Moderate',
        diagnosedBy: 'Dr. Sarah Omondi',
        diagnosedAt: 'Nairobi Hospital',
        department: 'Endocrinology',
        symptoms: ['Increased thirst', 'Frequent urination', 'Fatigue'],
        treatmentPlan: 'Diet control + Exercise + Medication',
        medications: ['Metformin 500mg twice daily'],
        lastCheckup: '2024-04-20',
        nextAppointment: '2024-07-20',
        notes: 'HbA1c at 6.8%. Good glycemic control. Continue current management.'
      }
    ],
    allergies: [
      { 
        id: 1, 
        name: 'Penicillin', 
        severity: 'Severe', 
        reaction: 'Anaphylaxis - difficulty breathing, swelling, rash',
        diagnosedDate: '2015-03-10',
        diagnosedBy: 'Dr. Peter Mwangi',
        diagnosedAt: 'Kenyatta National Hospital',
        emergencyAction: 'Immediate epinephrine required. Call emergency services.',
        alternatives: ['Azithromycin', 'Clarithromycin', 'Doxycycline']
      },
      { 
        id: 2, 
        name: 'Sulfa drugs', 
        severity: 'Moderate', 
        reaction: 'Skin rash, itching, hives',
        diagnosedDate: '2018-07-22',
        diagnosedBy: 'Dr. Jane Wanjiku',
        diagnosedAt: 'Nairobi Hospital',
        emergencyAction: 'Discontinue medication. Antihistamines for symptom relief.',
        alternatives: ['Non-sulfonamide antibiotics as appropriate']
      }
    ],
    medications: [
      { 
        id: 1, 
        name: 'Metformin', 
        dosage: '500mg', 
        frequency: 'Twice daily (morning & evening)', 
        prescribedBy: 'Dr. Sarah Omondi', 
        prescribedAt: 'Nairobi Hospital',
        startDate: '2020-11-10', 
        status: 'active',
        purpose: 'Blood sugar control for Type 2 Diabetes',
        sideEffects: ['Mild nausea', 'Stomach upset'],
        refills: 2,
        lastRefill: '2024-05-01',
        nextRefill: '2024-06-01'
      },
      { 
        id: 2, 
        name: 'Amlodipine', 
        dosage: '5mg', 
        frequency: 'Once daily (morning)', 
        prescribedBy: 'Dr. James Kimani', 
        prescribedAt: 'Nairobi Hospital',
        startDate: '2019-06-20', 
        status: 'active',
        purpose: 'Blood pressure control for Hypertension',
        sideEffects: ['Ankle swelling', 'Flushing'],
        refills: 3,
        lastRefill: '2024-04-15',
        nextRefill: '2024-07-15'
      },
      { 
        id: 3, 
        name: 'Amoxicillin', 
        dosage: '500mg', 
        frequency: 'Three times daily', 
        prescribedBy: 'Dr. Michael Omondi', 
        prescribedAt: 'Aga Khan Hospital',
        startDate: '2024-05-10', 
        endDate: '2024-05-17', 
        status: 'completed',
        purpose: 'Treatment of respiratory tract infection',
        sideEffects: ['None reported'],
        refills: 0,
        lastRefill: null,
        nextRefill: null
      }
    ],
    surgeries: [
      { 
        id: 1, 
        name: 'Appendectomy', 
        date: '2010-03-15', 
        hospital: 'Kenyatta National Hospital', 
        surgeon: 'Dr. Robert Mutua',
        anesthesia: 'General',
        duration: '45 minutes',
        notes: 'Uncomplicated recovery. Laparoscopic procedure. No post-op complications.',
        followUp: 'Completed'
      }
    ]
  },
  
  // Connected Hospitals
  hospitals: [
    {
      id: 'nrb-hosp-001',
      name: 'Nairobi Hospital',
      logo: '🏥',
      type: 'Private',
      location: 'Argwings Kodhek Rd, Nairobi',
      phone: '+254 20 2845000',
      email: 'info@nairobihospital.org',
      website: 'https://www.nairobihospital.org',
      bookingUrl: 'https://www.nairobihospital.org/online-appointment',
      departments: ['Cardiology', 'Endocrinology', 'General Medicine', 'Orthopedics', 'Pediatrics', 'Obstetrics & Gynecology'],
      hasOnlineBooking: true,
      connectedSince: '2023-01-15',
      visitsCount: 12,
      lastVisit: '2024-05-12'
    },
    {
      id: 'knh-002',
      name: 'Kenyatta National Hospital',
      logo: '🏛️',
      type: 'Public',
      location: 'Hospital Rd, Nairobi',
      phone: '+254 20 2726300',
      email: 'knh@knh.or.ke',
      website: 'https://www.knh.or.ke',
      bookingUrl: 'https://www.knh.or.ke/appointments',
      departments: ['General Medicine', 'Surgery', 'Pediatrics', 'Orthopedics', 'Radiology'],
      hasOnlineBooking: true,
      connectedSince: '2022-08-20',
      visitsCount: 8,
      lastVisit: '2024-05-08'
    },
    {
      id: 'aga-khan-003',
      name: 'Aga Khan University Hospital',
      logo: '🏨',
      type: 'Private',
      location: '3rd Parklands Avenue, Nairobi',
      phone: '+254 20 3662000',
      email: 'akuh.nairobi@aku.edu',
      website: 'https://www.aku.edu/hospitals/nairobi',
      bookingUrl: 'https://www.aku.edu/hospitals/nairobi/appointments',
      departments: ['Cardiology', 'Neurology', 'Oncology', 'Pediatrics', 'Obstetrics & Gynecology', 'General Medicine'],
      hasOnlineBooking: true,
      connectedSince: '2023-06-10',
      visitsCount: 5,
      lastVisit: '2024-04-22'
    }
  ],
  
  // Active & Past Visit Tabs
  visitTabs: [
    {
      id: 'visit-2024-001',
      hospitalId: 'nrb-hosp-001',
      hospitalName: 'Nairobi Hospital',
      hospitalLogo: '🏥',
      status: 'active',
      openedAt: '2024-05-20T09:30:00',
      closedAt: null,
      department: 'Cardiology',
      doctor: 'Dr. James Kimani',
      doctorLicense: 'MPDB-12345',
      
      timeline: [
        {
          step: 'registration',
          timestamp: '2024-05-20T09:30:00',
          status: 'completed',
          title: 'Registration',
          description: 'Patient checked in, vitals recorded',
          cost: 500,
          paid: true,
          vitals: {
            bloodPressure: '140/90 mmHg',
            heartRate: '78 bpm',
            temperature: '36.5°C',
            weight: '78 kg',
            height: '175 cm'
          }
        },
        {
          step: 'consultation',
          timestamp: '2024-05-20T10:15:00',
          status: 'completed',
          title: 'Doctor Consultation',
          description: 'Cardiology consultation with Dr. Kimani',
          cost: 2000,
          paid: false,
          details: {
            chiefComplaint: 'Chest pain on exertion',
            history: 'Patient reports chest tightness during physical activity, lasting 5-10 minutes',
            examination: 'BP: 140/90, HR: 78, Chest clear, No edema',
            diagnosis: 'Hypertension, Grade 2 + Angina pectoris',
            notes: 'Patient advised lifestyle modifications. Schedule stress test.',
            prescriptions: [
              { name: 'Amlodipine', dosage: '10mg', frequency: 'Once daily', duration: '30 days', cost: 450, status: 'dispensed' },
              { name: 'Aspirin', dosage: '75mg', frequency: 'Once daily', duration: '30 days', cost: 120, status: 'dispensed' }
            ]
          }
        },
        {
          step: 'lab_tests',
          timestamp: '2024-05-20T10:45:00',
          status: 'completed',
          title: 'Laboratory Tests',
          description: 'ECG, Lipid Profile, HbA1c',
          cost: 2500,
          paid: false,
          details: {
            tests: [
              { name: 'ECG', result: 'Normal sinus rhythm, no ST changes', status: 'normal', cost: 800, file: 'ecg-report.pdf' },
              { name: 'Lipid Profile', result: 'Total Cholesterol: 5.2 mmol/L (Borderline)', status: 'borderline', cost: 900, file: 'lipid-report.pdf' },
              { name: 'HbA1c', result: '7.2% (Poor control)', status: 'abnormal', cost: 800, file: 'hba1c-report.pdf' }
            ]
          }
        },
        {
          step: 'imaging',
          timestamp: '2024-05-20T14:00:00',
          status: 'completed',
          title: 'Echocardiogram',
          description: 'Cardiac imaging',
          cost: 3500,
          paid: false,
          details: {
            findings: 'Normal LV function, EF 60%, No wall motion abnormalities',
            impression: 'Normal echocardiogram',
            file: 'echo-report.pdf'
          }
        },
        {
          step: 'billing',
          timestamp: '2024-05-20T15:30:00',
          status: 'pending_payment',
          title: 'Billing & Payment',
          description: 'Pending insurance verification',
          cost: 9500,
          paid: false,
          details: {
            breakdown: [
              { item: 'Registration', cost: 500 },
              { item: 'Consultation (Cardiology)', cost: 2000 },
              { item: 'ECG', cost: 800 },
              { item: 'Lipid Profile', cost: 900 },
              { item: 'HbA1c', cost: 800 },
              { item: 'Echocardiogram', cost: 3500 },
              { item: 'Medications', cost: 570 }
            ],
            insurance: {
              provider: 'NHIF',
              coverage: 6000,
              patientPays: 3500,
              claimStatus: 'processing'
            },
            paymentMethods: ['M-Pesa', 'Card', 'Insurance', 'Cash']
          }
        },
        {
          step: 'discharge',
          timestamp: null,
          status: 'pending',
          title: 'Discharge',
          description: 'Pending payment clearance',
          cost: 0,
          paid: false,
          details: {
            instructions: [
              'Take medications as prescribed',
              'Follow-up in 2 weeks',
              'Schedule stress test within 1 month',
              'Maintain low-sodium diet',
              'Monitor blood pressure daily'
            ],
            followUpDate: '2024-06-03',
            emergencyContact: 'Nairobi Hospital Emergency: 0709 854 000'
          }
        }
      ],
      
      communications: [
        {
          id: 1,
          from: 'hospital',
          fromName: 'Nairobi Hospital',
          message: 'Your lab results are ready. ECG normal, but HbA1c elevated at 7.2%. Please discuss with your doctor.',
          timestamp: '2024-05-20T13:30:00',
          read: true,
          type: 'info'
        },
        {
          id: 2,
          from: 'patient',
          fromName: 'Brian Otieno',
          message: 'Can I get a copy of my ECG report for my records?',
          timestamp: '2024-05-20T13:35:00',
          read: true,
          type: 'request'
        },
        {
          id: 3,
          from: 'hospital',
          fromName: 'Dr. Kimani',
          message: 'ECG report uploaded to your records. Also attaching echocardiogram results - all looks good.',
          timestamp: '2024-05-20T14:45:00',
          read: false,
          type: 'response'
        },
        {
          id: 4,
          from: 'system',
          fromName: 'Billing Department',
          message: 'Your bill of KES 9,500 is ready. NHIF claim submitted (KES 6,000). Your portion: KES 3,500.',
          timestamp: '2024-05-20T15:30:00',
          read: false,
          type: 'billing'
        }
      ],
      
      documents: [
        { id: 1, name: 'Visit Summary', type: 'pdf', category: 'clinical', url: '#', uploadedAt: '2024-05-20T15:00:00', size: '245 KB' },
        { id: 2, name: 'ECG Report', type: 'pdf', category: 'lab', url: '#', uploadedAt: '2024-05-20T13:00:00', size: '1.2 MB' },
        { id: 3, name: 'Echocardiogram', type: 'pdf', category: 'imaging', url: '#', uploadedAt: '2024-05-20T14:30:00', size: '3.5 MB' },
        { id: 4, name: 'Lab Results - Lipid', type: 'pdf', category: 'lab', url: '#', uploadedAt: '2024-05-20T13:00:00', size: '180 KB' },
        { id: 5, name: 'Lab Results - HbA1c', type: 'pdf', category: 'lab', url: '#', uploadedAt: '2024-05-20T13:00:00', size: '165 KB' },
        { id: 6, name: 'Prescription', type: 'pdf', category: 'clinical', url: '#', uploadedAt: '2024-05-20T11:00:00', size: '120 KB' },
        { id: 7, name: 'Receipt - Registration', type: 'pdf', category: 'billing', url: '#', uploadedAt: '2024-05-20T09:30:00', size: '85 KB' }
      ],
      
      totalCost: 9570,
      amountPaid: 500,
      insurancePending: 6000,
      patientBalance: 3070,
      paymentStatus: 'partial'
    },
    
    // Past Visit
    {
      id: 'visit-2024-002',
      hospitalId: 'knh-002',
      hospitalName: 'Kenyatta National Hospital',
      hospitalLogo: '🏛️',
      status: 'completed',
      openedAt: '2024-05-08T08:00:00',
      closedAt: '2024-05-08T12:30:00',
      department: 'General Medicine',
      doctor: 'Dr. Jane Wanjiku',
      doctorLicense: 'MPDB-67890',
      
      timeline: [
        {
          step: 'registration',
          timestamp: '2024-05-08T08:00:00',
          status: 'completed',
          title: 'Registration',
          cost: 100,
          paid: true
        },
        {
          step: 'consultation',
          timestamp: '2024-05-08T09:30:00',
          status: 'completed',
          title: 'General Consultation',
          cost: 500,
          paid: true,
          details: {
            chiefComplaint: 'Routine diabetes follow-up',
            diagnosis: 'Type 2 Diabetes - Stable',
            notes: 'Patient doing well on current regimen. Continue Metformin.',
            prescriptions: [
              { name: 'Metformin', dosage: '500mg', frequency: 'Twice daily', duration: '90 days', cost: 1800, status: 'dispensed' }
            ]
          }
        },
        {
          step: 'lab_tests',
          timestamp: '2024-05-08T10:00:00',
          status: 'completed',
          title: 'Fasting Blood Sugar',
          cost: 300,
          paid: true,
          details: {
            tests: [
              { name: 'FBS', result: '7.1 mmol/L (Target: <7.0)', status: 'borderline', cost: 300, file: 'fbs-report.pdf' }
            ]
          }
        },
        {
          step: 'billing',
          timestamp: '2024-05-08T12:00:00',
          status: 'completed',
          title: 'Billing',
          cost: 2700,
          paid: true
        },
        {
          step: 'discharge',
          timestamp: '2024-05-08T12:30:00',
          status: 'completed',
          title: 'Discharge',
          cost: 0,
          paid: true,
          details: {
            instructions: ['Continue current medications', 'Follow-up in 3 months', 'Monitor blood sugar daily'],
            followUpDate: '2024-08-08'
          }
        }
      ],
      
      communications: [],
      documents: [
        { id: 1, name: 'Visit Summary', type: 'pdf', category: 'clinical', url: '#', uploadedAt: '2024-05-08T12:00:00', size: '210 KB' },
        { id: 2, name: 'Lab Results - FBS', type: 'pdf', category: 'lab', url: '#', uploadedAt: '2024-05-08T11:00:00', size: '150 KB' },
        { id: 3, name: 'Prescription', type: 'pdf', category: 'clinical', url: '#', uploadedAt: '2024-05-08T10:00:00', size: '130 KB' },
        { id: 4, name: 'Receipt - Full Payment', type: 'pdf', category: 'billing', url: '#', uploadedAt: '2024-05-08T12:00:00', size: '95 KB' }
      ],
      
      totalCost: 2700,
      amountPaid: 2700,
      insurancePending: 0,
      patientBalance: 0,
      paymentStatus: 'paid'
    }
  ],
  
  // Legacy Records (for backward compatibility)
  records: [
    {
      id: 1,
      type: 'lab',
      title: 'Complete Blood Count',
      provider: 'Nairobi Hospital Lab',
      date: '2024-05-12',
      status: 'completed',
      icon: 'flask',
      details: 'Hemoglobin: 14.2 g/dL, WBC: 7.5 x10^9/L, Platelets: 250 x10^9/L',
      color: 'blue',
      visitTabId: 'visit-2024-001'
    },
    {
      id: 2,
      type: 'prescription',
      title: 'Amoxicillin 500mg',
      provider: 'Dr. Omondi - City Clinic',
      date: '2024-05-10',
      status: 'active',
      icon: 'pill',
      details: 'For respiratory infection. Take 3x daily for 7 days.',
      color: 'orange',
      visitTabId: null
    },
    {
      id: 3,
      type: 'visit',
      title: 'Visit Summary',
      provider: 'Kenyatta National Hospital',
      date: '2024-05-08',
      status: 'completed',
      icon: 'stethoscope',
      details: 'Routine checkup. Blood pressure stable at 130/85. Continue current medication.',
      color: 'green',
      visitTabId: 'visit-2024-002'
    },
    {
      id: 4,
      type: 'imaging',
      title: 'Chest X-Ray',
      provider: 'Aga Khan Hospital',
      date: '2024-04-22',
      status: 'completed',
      icon: 'scan',
      details: 'No abnormalities detected. Lungs clear.',
      color: 'blue',
      visitTabId: null
    }
  ],
  
  // Access Shares
  accessShares: [
    {
      id: 1,
      type: 'doctor',
      recipient: 'Dr. Kimani',
      recipientId: 'MPDB-12345',
      hospital: 'Nairobi Hospital',
      accessType: 'View Only',
      expiresIn: '7 Days',
      createdAt: '2024-05-15',
      status: 'active',
      accessCount: 3,
      lastAccessed: '2024-05-20T10:15:00'
    }
  ],
  
  // Notifications
  notifications: [
    {
      id: 1,
      type: 'billing',
      title: 'Payment Due',
      message: 'You have a pending balance of KES 3,070 at Nairobi Hospital',
      timestamp: '2024-05-20T15:30:00',
      read: false,
      action: 'Pay Now',
      visitTabId: 'visit-2024-001'
    },
    {
      id: 2,
      type: 'appointment',
      title: 'Upcoming Appointment',
      message: 'Follow-up with Dr. Kimani on June 3rd, 2024 at 10:00 AM',
      timestamp: '2024-05-20T08:00:00',
      read: false,
      action: 'View Details'
    },
    {
      id: 3,
      type: 'result',
      title: 'New Lab Result',
      message: 'Your HbA1c result is ready. Value: 7.2%',
      timestamp: '2024-05-20T13:00:00',
      read: true,
      action: 'View Result',
      visitTabId: 'visit-2024-001'
    }
  ]
};

// Helper functions
export const getEmergencyData = () => {
  const { profile, healthSummary } = patientData;
  return {
    bloodType: profile.bloodType,
    allergies: healthSummary.allergies.map(a => a.name).join(', ') || 'None known',
    conditions: healthSummary.conditions.map(c => c.name).join(', ') || 'None',
    currentMedications: healthSummary.medications
      .filter(m => !m.endDate || new Date(m.endDate) >= new Date())
      .map(m => m.name)
      .join(', ') || 'None',
    emergencyContact: profile.emergencyContact
  };
};

export const getShareableSummary = () => {
  const { profile, healthSummary, records } = patientData;
  return {
    patientName: `${profile.firstName} ${profile.lastName}`,
    conditions: healthSummary.conditions,
    allergies: healthSummary.allergies,
    currentMedications: healthSummary.medications.filter(m => !m.endDate || new Date(m.endDate) >= new Date()),
    recentRecords: records.slice(0, 5),
    generatedAt: new Date().toISOString()
  };
};
