/**
 * Patient Timeline Screen
 * Medical-grade clinical timeline interface
 * Matches the reference design exactly
 */

import React, { useState } from 'react';
import Header from '../components/Header';
import fhirService from '../services/fhirService';
import { 
  Activity, ChevronDown, ChevronRight, FileText, Share2, 
  Plus, Building2, AlertCircle, CheckCircle2,
  Search, MoreHorizontal, Stethoscope, FlaskConical,
  ArrowUpDown, Database
} from 'lucide-react';

// Mock patient data
const PATIENT_DATA = {
  profile: {
    firstName: 'Brian',
    lastName: 'Otieno',
    healthId: 'ORIGIN-KE-123456789',
    gender: 'Male',
    age: 32,
    bloodGroup: 'O+',
    dateOfBirth: '14 May 1993',
    memberSince: '12 Jan 2023'
  },
  stats: {
    hospitals: 5,
    records: 24,
    allergies: 3,
    chronicConditions: 2
  },
  vitals: {
    bp: { value: '120/80', unit: 'mmHg', date: '5 Apr 2026' },
    pulse: { value: 76, unit: 'bpm', date: '5 Apr 2026' },
    temp: { value: 36.8, unit: '°C', date: '5 Apr 2026' },
    weight: { value: 72, unit: 'kg', date: '5 Apr 2026' }
  },
  allergies: ['Penicillin', 'Pollen', 'Peanuts'],
  chronicConditions: ['Hypertension', 'Asthma'],
  recentDocuments: [
    { title: 'Blood Test Report', date: '5 Apr 2026', type: 'lab' },
    { title: 'Discharge Summary', date: '12 Mar 2026', type: 'summary' },
    { title: 'ECG Report', date: '10 Mar 2026', type: 'cardiology' }
  ]
};

// Timeline events data (chronological - oldest first)
const TIMELINE_EVENTS = [
  {
    id: 'evt-001',
    date: '3 Apr 2026',
    time: '12:30 PM',
    type: 'observation',
    title: 'Observation',
    description: 'Fever, fatigue, abdominal pain',
    reason: 'Initial patient presentation.',
    doctor: 'Nurse W. Akinyi',
    hospital: 'Nairobi Hospital',
    status: 'completed',
    iconColor: 'bg-gray-100 text-gray-600',
    borderColor: 'border-gray-200'
  },
  {
    id: 'evt-002',
    date: '3 Apr 2026',
    time: '12:45 PM',
    type: 'hypothesis',
    title: 'Hypothesis',
    description: 'Suspected Typhoid',
    reason: 'Symptoms match typhoid profile. Recent local outbreak reported.',
    doctor: 'Dr. A. Kimani',
    hospital: 'Nairobi Hospital',
    status: 'suspected',
    iconColor: 'bg-amber-100 text-amber-600',
    borderColor: 'border-amber-200',
    badge: { text: 'Suspected', color: 'bg-amber-100 text-amber-700' }
  },
  {
    id: 'evt-003',
    date: '3 Apr 2026',
    time: '01:10 PM',
    type: 'test',
    title: 'Test Ordered',
    description: 'Blood culture + Widal test',
    reason: 'Confirm suspected typhoid infection.',
    doctor: 'Dr. A. Kimani',
    hospital: 'Nairobi Hospital',
    status: 'pending',
    iconColor: 'bg-blue-100 text-blue-600',
    borderColor: 'border-blue-200'
  },
  {
    id: 'evt-004',
    date: '5 Apr 2026',
    time: '09:30 AM',
    type: 'revision',
    title: 'Revision',
    description: 'Typhoid infection ruled out',
    reason: 'Blood culture and Widal test negative. Lab results contradict initial hypothesis.',
    doctor: 'Dr. A. Kimani',
    hospital: 'Nairobi Hospital',
    status: 'ruled_out',
    iconColor: 'bg-red-100 text-red-600',
    borderColor: 'border-red-200',
    badge: { text: 'Typhoid Ruled Out', color: 'bg-red-100 text-red-700' }
  },
  {
    id: 'evt-005',
    date: '5 Apr 2026',
    time: '10:00 AM',
    type: 'diagnosis',
    title: 'Diagnosis',
    description: 'Acute viral gastroenteritis',
    reason: 'Lab results negative for bacteria. Symptoms progression aligned with viral pattern.',
    doctor: 'Dr. A. Kimani',
    hospital: 'Nairobi Hospital',
    status: 'confirmed',
    iconColor: 'bg-emerald-100 text-emerald-600',
    borderColor: 'border-emerald-200',
    badge: { text: 'Confirmed', color: 'bg-emerald-100 text-emerald-700' },
    isLatest: true
  }
];

const CASE_DATA = {
  title: 'Febrile Illness (Apr 2026)',
  status: 'Active',
  startDate: '3 Apr 2026',
  caseId: 'CASE-APR-2026-01'
};

// Event type icons
const EventIcon = ({ type, className }) => {
  const icons = {
    observation: Activity,
    hypothesis: Stethoscope,
    test: FlaskConical,
    revision: ArrowUpDown,
    diagnosis: CheckCircle2
  };
  const Icon = icons[type] || Activity;
  return <Icon className={className} size={18} />;
};

// Timeline Event Card
const TimelineEvent = ({ event, isLast }) => {
  return (
    <div className="relative">
      {/* Timeline connector line */}
      {!isLast && (
        <div className="absolute left-[27px] top-[44px] w-[2px] h-[calc(100%-44px)] bg-gray-200" />
      )}

      <div className="flex gap-4">
        {/* Left side - Date and icon */}
        <div className="flex flex-col items-center w-[100px] flex-shrink-0">
          <div className="text-xs text-gray-500 text-right w-full pr-2">
            <div className="font-medium">{event.date}</div>
            <div>{event.time}</div>
          </div>
          
          {/* Icon circle */}
          <div className={`w-14 h-14 rounded-full ${event.iconColor} flex items-center justify-center mt-2 border-4 border-white shadow-sm z-10`}>
            <EventIcon type={event.type} />
          </div>
        </div>

        {/* Right side - Content card */}
        <div className={`flex-1 pb-6 ${event.isLatest ? 'bg-emerald-50/50 rounded-xl p-4 -m-4 mb-2' : ''}`}>
          <div className={`bg-white rounded-xl border ${event.borderColor} p-4 shadow-sm hover:shadow-md transition-shadow`}>
            {/* Header */}
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className={`text-sm font-semibold ${
                  event.type === 'diagnosis' ? 'text-emerald-700' :
                  event.type === 'revision' ? 'text-red-600' :
                  event.type === 'hypothesis' ? 'text-amber-600' :
                  event.type === 'test' ? 'text-blue-600' :
                  'text-gray-700'
                }`}>
                  {event.title}
                </span>
                {event.badge && (
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${event.badge.color}`}>
                    {event.badge.text}
                  </span>
                )}
              </div>
              
              <button className="text-gray-400 hover:text-gray-600">
                <MoreHorizontal size={16} />
              </button>
            </div>

            {/* Description */}
            <p className="font-medium text-gray-900 mb-2">{event.description}</p>

            {/* Reason */}
            <p className="text-sm text-gray-500 mb-3">Reason: {event.reason}</p>

            {/* Doctor & Hospital */}
            <div className="flex items-center gap-3 text-sm">
              <span className="text-gray-700">{event.doctor}</span>
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded text-xs font-medium">
                {event.hospital}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Vital Card
const VitalCard = ({ label, value, unit, date }) => (
  <div className="bg-white rounded-xl p-3 border border-gray-100">
    <div className="text-xs text-gray-500 mb-1">{label}</div>
    <div className="flex items-baseline gap-1">
      <span className="text-lg font-semibold text-gray-900">{value}</span>
      <span className="text-xs text-gray-500">{unit}</span>
    </div>
  </div>
);

const PatientTimelineScreen = ({ isDesktop, onBack, onNavigate }) => {
  const [activeTab, setActiveTab] = useState('timeline');
  const [patient] = useState(PATIENT_DATA);
  const [events] = useState(TIMELINE_EVENTS);
  const [caseInfo] = useState(CASE_DATA);

  // FHIR Export Handler
  const handleExportFHIR = () => {
    const clinicalCase = {
      id: caseInfo?.caseId || 'case-001',
      title: caseInfo?.title || 'Clinical Case',
      hospitalId: caseInfo?.hospital?.id,
      createdAt: caseInfo?.createdAt,
      updatedAt: caseInfo?.updatedAt,
      events: events.map(event => ({
        id: event.id,
        event_type: event.type,
        clinicalNote: event.title || event.note,
        reasoning: event.description,
        createdAt: event.date,
        trust_score: event.trust,
        created_by: event.doctor?.name,
        evidence: event.evidence
      }))
    };

    const patientData = {
      healthId: patient?.profile?.healthId,
      name: `${patient?.profile?.firstName} ${patient?.profile?.lastName}`,
      gender: patient?.profile?.gender,
      dateOfBirth: patient?.profile?.birthDate,
      phone: patient?.profile?.phone,
      address: patient?.profile?.address,
      emergencyContact: patient?.emergencyContact
    };

    const fhirBundle = fhirService.generateFHIRBundle(clinicalCase, patientData);
    
    // Validate the bundle
    const validation = fhirService.validateFHIRBundle(fhirBundle);
    if (!validation.valid) {
      console.error('FHIR Validation Errors:', validation.errors);
      alert('Export validation failed. Check console for details.');
      return;
    }

    // Download the bundle
    const filename = `origin-health-fhir-${patientData.healthId || 'record'}-${new Date().toISOString().split('T')[0]}.json`;
    fhirService.downloadFHIRBundle(fhirBundle, filename);
    
    console.log('FHIR Bundle exported successfully:', fhirBundle);
  };

  const tabs = [
    { id: 'timeline', label: 'Timeline' },
    { id: 'summary', label: 'Summary' },
    { id: 'results', label: 'Results' },
    { id: 'documents', label: 'Documents' },
    { id: 'vitals', label: 'Vitals' },
    { id: 'prescriptions', label: 'Prescriptions' }
  ];

  return (
    <div className="min-h-full bg-gray-50">
        {/* Mobile Header */}
        {!isDesktop && (
          <Header 
            title="Patient Timeline" 
            showBack={true}
            onBack={onBack}
          />
        )}

        {/* Desktop Header */}
        {isDesktop && (
          <div className="bg-white border-b border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button 
                  onClick={onBack}
                  className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <ChevronRight className="rotate-180" size={20} />
                </button>
                <h1 className="text-xl font-semibold text-gray-900">Patient Timeline</h1>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input 
                    type="text"
                    placeholder="Search records, hospitals, doctors..."
                    className="pl-10 pr-4 py-2 bg-gray-100 rounded-xl text-sm w-80 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <button className="p-2 hover:bg-gray-100 rounded-xl relative">
                  <AlertCircle size={20} className="text-gray-600" />
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
                </button>
                <div className="w-10 h-10 bg-gray-200 rounded-full overflow-hidden">
                  <img src="/avatar.jpg" alt="Profile" className="w-full h-full object-cover" />
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="p-6">
          {/* Patient Header Card */}
          <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-2xl p-6 text-white mb-6">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                {/* Avatar */}
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center text-2xl font-bold">
                  {patient.profile.firstName[0]}{patient.profile.lastName[0]}
                </div>
                
                <div>
                  <h2 className="text-2xl font-bold mb-1">
                    {patient.profile.firstName} {patient.profile.lastName}
                  </h2>
                  <p className="text-primary-100 text-sm mb-4">
                    {patient.profile.gender} • {patient.profile.age} Yrs • {patient.profile.bloodGroup} • {patient.profile.dateOfBirth}
                  </p>
                  
                  {/* Stats */}
                  <div className="flex gap-6">
                    <div className="text-center">
                      <p className="text-2xl font-bold">{patient.stats.hospitals}</p>
                      <p className="text-xs text-primary-200">Hospitals</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold">{patient.stats.records}</p>
                      <p className="text-xs text-primary-200">Records</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold">{patient.stats.allergies}</p>
                      <p className="text-xs text-primary-200">Allergies</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold">{patient.stats.chronicConditions}</p>
                      <p className="text-xs text-primary-200">Chronic Conditions</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Health ID */}
              <div className="text-right">
                <p className="text-xs text-primary-200 mb-1">Health ID</p>
                <p className="font-mono font-semibold">{patient.profile.healthId}</p>
                <button className="mt-2 p-1.5 bg-white/20 rounded-lg hover:bg-white/30 transition-colors">
                  <FileText size={16} />
                </button>
              </div>
            </div>
          </div>

          <div className="flex gap-6">
            {/* Left Column - Timeline */}
            <div className="flex-1">
              {/* Active Case Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold text-gray-900">Active Case: {caseInfo.title}</h3>
                  <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">
                    {caseInfo.status}
                  </span>
                </div>
                <div className="text-sm text-gray-500">
                  Started: {caseInfo.startDate} • Case ID: {caseInfo.caseId}
                  <button className="ml-2 p-1 hover:bg-gray-100 rounded">
                    <FileText size={14} />
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div className="bg-white rounded-t-xl border-b border-gray-200">
                <div className="flex">
                  {tabs.map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                        activeTab === tab.id
                          ? 'border-emerald-500 text-emerald-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Timeline Content */}
              <div className="bg-white rounded-b-xl p-6">
                {activeTab === 'timeline' && (
                  <div className="space-y-0">
                    {events.map((event, index) => (
                      <TimelineEvent 
                        key={event.id} 
                        event={event} 
                        isLast={index === events.length - 1}
                      />
                    ))}
                    
                    {/* Load more */}
                    <button className="w-full flex items-center justify-center gap-2 py-3 text-sm text-gray-500 hover:text-gray-700 transition-colors">
                      <ChevronDown size={16} />
                      Load earlier events
                    </button>
                  </div>
                )}

                {activeTab !== 'timeline' && (
                  <div className="text-center py-12 text-gray-500">
                    <FileText size={48} className="mx-auto mb-3 text-gray-300" />
                    <p>{tabs.find(t => t.id === activeTab)?.label} content would appear here</p>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column - Summary */}
            <div className="w-80 space-y-4">
              {/* Vitals */}
              <div className="bg-white rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-gray-900">Vitals <span className="text-gray-400 font-normal">(Latest)</span></h4>
                  <button className="text-xs text-primary-600 font-medium">View all</button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <VitalCard label="BP" value={patient.vitals.bp.value} unit={patient.vitals.bp.unit} />
                  <VitalCard label="Pulse" value={patient.vitals.pulse.value} unit={patient.vitals.pulse.unit} />
                  <VitalCard label="Temp" value={patient.vitals.temp.value} unit={patient.vitals.temp.unit} />
                  <VitalCard label="Weight" value={patient.vitals.weight.value} unit={patient.vitals.weight.unit} />
                </div>
              </div>

              {/* Allergies */}
              <div className="bg-white rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-gray-900">Allergies</h4>
                  <button className="text-xs text-primary-600 font-medium">View all</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {patient.allergies.map((allergy, idx) => (
                    <span key={idx} className="px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-sm font-medium">
                      {allergy}
                    </span>
                  ))}
                </div>
              </div>

              {/* Chronic Conditions */}
              <div className="bg-white rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-gray-900">Chronic Conditions</h4>
                  <button className="text-xs text-primary-600 font-medium">View all</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {patient.chronicConditions.map((condition, idx) => (
                    <span key={idx} className="px-3 py-1.5 bg-purple-50 text-purple-700 rounded-lg text-sm font-medium">
                      {condition}
                    </span>
                  ))}
                </div>
              </div>

              {/* Recent Documents */}
              <div className="bg-white rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-gray-900">Recent Documents</h4>
                  <button className="text-xs text-primary-600 font-medium">View all</button>
                </div>
                <div className="space-y-3">
                  {patient.recentDocuments.map((doc, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                        <FileText size={18} className="text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">{doc.title}</p>
                        <p className="text-xs text-gray-500">{doc.date}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white rounded-xl p-4">
                <h4 className="font-semibold text-gray-900 mb-3">Quick Actions</h4>
                <div className="grid grid-cols-2 gap-3">
                  <button className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors text-sm">
                    <Share2 size={16} className="text-primary-600" />
                    <span>Share Record</span>
                  </button>
                  <button 
                    onClick={handleExportFHIR}
                    className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors text-sm"
                  >
                    <Database size={16} className="text-emerald-600" />
                    <span>Export FHIR</span>
                  </button>
                  <button className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors text-sm">
                    <Plus size={16} className="text-primary-600" />
                    <span>Add Record</span>
                  </button>
                  <button className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors text-sm">
                    <Building2 size={16} className="text-primary-600" />
                    <span>Connect Hospital</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
  );
};

export default PatientTimelineScreen;
