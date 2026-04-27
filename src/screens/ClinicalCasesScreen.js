/**
 * Clinical Cases Screen
 * Patient view of their illness episodes and medical timeline
 */

import React, { useState, useEffect } from 'react';
import Header from '../components/Header';
import ClinicalCaseCard from '../components/ClinicalCaseCard';
import DoctorTimelineView from '../components/DoctorTimelineView';
import { 
  Plus, Activity, Share2, Download, 
  Shield, FileText
} from 'lucide-react';

// Mock data for demonstration
const MOCK_CASES = [
  {
    id: 'case-001',
    title: 'Febrile Illness - April 2026',
    case_type: 'general',
    status: 'active',
    start_date: '2026-04-03T12:45:00Z',
    event_count: 5,
    verified_count: 4,
    last_activity: '2026-04-05T10:00:00Z',
    primary_doctor_id: 'doc-001'
  },
  {
    id: 'case-002',
    title: 'Annual Checkup 2025',
    case_type: 'general',
    status: 'resolved',
    start_date: '2025-08-15T09:00:00Z',
    end_date: '2025-08-15T11:30:00Z',
    event_count: 3,
    verified_count: 3,
    last_activity: '2025-08-15T11:30:00Z'
  },
  {
    id: 'case-003',
    title: 'Hypertension Management',
    case_type: 'chronic',
    status: 'chronic',
    start_date: '2024-03-01T00:00:00Z',
    event_count: 12,
    verified_count: 10,
    last_activity: '2026-03-15T14:00:00Z'
  }
];

const MOCK_TIMELINE = {
  case: {
    id: 'case-001',
    title: 'Febrile Illness - April 2026',
    status: 'active',
    type: 'general',
    startDate: '2026-04-03T12:45:00Z',
    patient: {
      originId: 'ORG-KE-001',
      firstName: 'Brian',
      lastName: 'Otieno',
      bloodGroup: 'O+',
      age: 32
    }
  },
  events: [
    {
      id: 'evt-001',
      event_type: 'observation',
      clinical_note: 'Patient presents with fever (38.5°C), fatigue, and abdominal pain',
      reasoning: 'Initial triage assessment',
      status_change: 'suspected',
      event_sequence: 1,
      event_time: '2026-04-03T12:45:00Z',
      created_by_type: 'nurse',
      verified: true,
      source_name: 'Nairobi Hospital',
      trust: { trust_level: 'verified', overall_score: 85 }
    },
    {
      id: 'evt-002',
      event_type: 'hypothesis',
      clinical_note: 'Suspected typhoid infection',
      reasoning: 'Symptom pattern matches typhoid profile. Recent local outbreak reported in patient\'s area.',
      status_change: 'suspected',
      event_sequence: 2,
      event_time: '2026-04-03T13:00:00Z',
      created_by_type: 'doctor',
      verified: true,
      source_name: 'Dr. James Kimani',
      trust: { trust_level: 'verified', overall_score: 90 }
    },
    {
      id: 'evt-003',
      event_type: 'test_ordered',
      clinical_note: 'Blood culture and Widal test ordered',
      reasoning: 'Confirm or rule out bacterial infection',
      status_change: 'pending',
      event_sequence: 3,
      event_time: '2026-04-03T13:10:00Z',
      created_by_type: 'doctor',
      verified: true,
      source_name: 'Dr. James Kimani',
      trust: { trust_level: 'verified', overall_score: 88 }
    },
    {
      id: 'evt-004',
      event_type: 'result',
      clinical_note: 'Typhoid test negative. Blood culture negative for Salmonella.',
      reasoning: 'Lab results contradict initial typhoid hypothesis',
      status_change: 'ruled_out',
      event_sequence: 4,
      event_time: '2026-04-05T09:30:00Z',
      created_by_type: 'lab',
      verified: true,
      source_name: 'Nairobi Lab Services',
      evidence: [
        {
          title: 'Blood Culture Report',
          is_abnormal: false,
          verified: true
        }
      ],
      trust: { trust_level: 'verified', overall_score: 95 }
    },
    {
      id: 'evt-005',
      event_type: 'revision',
      clinical_note: 'Revised diagnosis: Acute viral gastroenteritis',
      reasoning: 'Lab results negative for bacterial infection. Symptom progression aligns with viral pattern.',
      status_change: 'confirmed',
      event_sequence: 5,
      event_time: '2026-04-05T10:00:00Z',
      created_by_type: 'doctor',
      verified: true,
      source_name: 'Dr. James Kimani',
      trust: { trust_level: 'verified', overall_score: 92 }
    }
  ],
  summary: {
    currentStatus: 'Acute viral gastroenteritis confirmed',
    diagnosis: 'Viral gastroenteritis',
    suspectedCondition: null,
    pendingTests: 0,
    totalEvents: 5,
    verifiedEvents: 5,
    lastUpdated: '2026-04-05T10:00:00Z'
  }
};

const ClinicalCasesScreen = ({ isDesktop, onBack }) => {
  const [cases, setCases] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [timeline, setTimeline] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setCases(MOCK_CASES);
      setLoading(false);
    }, 500);
  }, []);

  const handleCaseClick = (caseData) => {
    setSelectedCase(caseData);
    // In real app: fetch timeline from API
    if (caseData.id === 'case-001') {
      setTimeline(MOCK_TIMELINE);
    } else {
      setTimeline(null);
    }
  };

  const handleBackToList = () => {
    setSelectedCase(null);
    setTimeline(null);
  };

  const handleShareCase = () => {
    // Open share dialog
    alert('Share case with doctor functionality would open here');
  };

  const handleExportCase = () => {
    // Export case data
    alert('Export to PDF/FHIR functionality would trigger here');
  };

  // Case detail view
  if (selectedCase) {
    return (
      <div className="min-h-full bg-gray-50">
        <Header 
          title={selectedCase.title}
          showBack={true}
          onBack={handleBackToList}
          rightElement={
            <div className="flex gap-2">
              <button 
                onClick={handleShareCase}
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                title="Share with doctor"
              >
                <Share2 size={20} className="text-gray-600" />
              </button>
              <button 
                onClick={handleExportCase}
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                title="Export case"
              >
                <Download size={20} className="text-gray-600" />
              </button>
            </div>
          }
        />

        <div className="pb-4">
          {timeline ? (
            <DoctorTimelineView timeline={timeline} />
          ) : (
            <div className="p-8 text-center text-gray-500">
              <FileText size={48} className="mx-auto mb-3 text-gray-300" />
              <p>Timeline data not available for this case</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Cases list view
  return (
    <div className="min-h-full bg-gray-50">
      <Header 
        title="My Clinical Cases"
        showBack={true}
        onBack={onBack}
        showHelp={true}
      />

      <div className="px-4 pb-4 space-y-4">
        {/* Info banner */}
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <Shield size={20} className="text-blue-600 mt-0.5" />
            <div>
              <p className="font-medium text-blue-900">Your Medical Timeline</p>
              <p className="text-sm text-blue-700 mt-1">
                Each case shows the full reasoning chain: what was suspected, tested, and confirmed.
              </p>
            </div>
          </div>
        </div>

        {/* Add case button */}
        <button className="w-full flex items-center justify-center gap-2 p-4 bg-white border-2 border-dashed border-gray-300 rounded-xl hover:border-primary-500 hover:bg-primary-50 transition-all">
          <Plus size={20} className="text-primary-600" />
          <span className="font-medium text-primary-700">Start New Case</span>
        </button>

        {/* Cases list */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-40 bg-white rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : cases.length > 0 ? (
          <div className="space-y-4">
            {cases.map((caseData) => (
              <ClinicalCaseCard 
                key={caseData.id}
                caseData={caseData}
                onClick={() => handleCaseClick(caseData)}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Activity size={48} className="mx-auto mb-3 text-gray-300" />
            <p className="text-gray-500">No clinical cases yet</p>
            <p className="text-sm text-gray-400 mt-1">
              Cases are created automatically when you visit a hospital
            </p>
          </div>
        )}

        {/* Trust indicator */}
        <div className="flex items-center justify-center gap-2 text-xs text-gray-400 pt-4">
          <Shield size={14} className="text-emerald-500" />
          <span>All events are cryptographically signed and auditable</span>
        </div>
      </div>
    </div>
  );
};

export default ClinicalCasesScreen;
