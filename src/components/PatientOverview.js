import React from 'react';
import { 
  Activity, AlertTriangle,
  FileText, CheckCircle, Clock, ChevronRight,
  User, MapPin, Calendar, Shield
} from 'lucide-react';

/**
 * Patient Overview Component
 * Based on reference image design
 * Shows comprehensive patient health summary with:
 * - Personal details (name, age, location, Health ID)
 * - Latest vitals (BP, Pulse, Temp, Weight)
 * - Medical progress timeline
 * - Active case information
 * - Alerts & risks
 * - Documents and results
 */

const PatientOverview = ({ patient, onNavigate }) => {
  // Default patient data if not provided
  const defaultPatient = {
    name: 'Brian Otieno',
    gender: 'Male',
    age: 32,
    dateOfBirth: '14 May 1993',
    location: 'Nairobi',
    healthId: 'ORIGIN-KE-57488292',
    photo: null, // URL to photo or null for default
    vitals: {
      bp: { value: '118/78', unit: 'mmHg', status: 'normal' },
      pulse: { value: 74, unit: 'bpm', status: 'normal' },
      temp: { value: 36.6, unit: '°C', status: 'normal' },
      weight: { value: 70, unit: 'kg', status: 'normal' }
    },
    timeline: [
      { month: 'Jan', value: 65 },
      { month: 'Feb', value: 68 },
      { month: 'Mar', value: 72 },
      { month: 'Apr', value: 70 },
      { month: 'May', value: 75 },
      { month: 'Jun', value: 78 },
      { month: 'Jul', value: 74 },
      { month: 'Aug', value: 76 },
      { month: 'Sep', value: 80 },
      { month: 'Oct', value: 82 },
      { month: 'Nov', value: 78 },
      { month: 'Dec', value: 85 }
    ],
    activeCase: {
      title: 'Persistent Respiratory Issue',
      status: 'Active',
      period: 'Apr 2026',
      diagnosis: {
        name: 'Bronchiectasis',
        status: 'Confirmed',
        reason: 'Lab results negative for bacteria. Symptoms progression aligned with viral pattern.'
      },
      supporting: 'Blood culture and Widal test negative. Lab results confirm initial hypothesis.'
    },
    documents: [
      { type: 'Blood Test Report', date: '5 Apr 2026' },
      { type: 'Discharge Summary', date: '10 Mar 2026' },
      { type: 'ECG Report', date: '12 Mar 2026' }
    ],
    alerts: [
      { type: 'warning', name: 'Asthmatic' },
      { type: 'caution', name: 'Dust Allergy' },
      { type: 'critical', name: 'Penicillin Allergy' }
    ],
    caseJourney: [
      { status: 'Diagnosis Confirmed', date: 'Jan 2024', completed: true },
      { status: 'Hypothesis (Suspected)', date: 'Feb 2024', completed: true },
      { status: 'Hypothesis (Suspected)', date: 'Mar 2024', completed: true },
      { status: 'Hypothesis (Suspected)', date: 'Apr 2024', completed: false },
      { status: 'Test ordered', date: 'May 2024', completed: false },
      { status: 'Documents Results', date: 'Jun 2024', completed: false }
    ],
    connectedToNetwork: true
  };

  const data = patient || defaultPatient;

  // Calculate min and max for chart scaling
  const minValue = Math.min(...data.timeline.map(t => t.value));
  const maxValue = Math.max(...data.timeline.map(t => t.value));
  const range = maxValue - minValue || 1;


  const getAlertStyle = (type) => {
    switch (type) {
      case 'warning': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'caution': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'critical': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-4">
            {/* Profile Photo */}
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center text-white text-xl font-bold">
              {data.photo ? (
                <img src={data.photo} alt={data.name} className="w-full h-full rounded-full object-cover" />
              ) : (
                data.name.split(' ').map(n => n[0]).join('')
              )}
            </div>
            
            {/* Patient Info */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{data.name}</h2>
              <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                <span className="flex items-center gap-1">
                  <User size={14} />
                  {data.gender}
                </span>
                <span>•</span>
                <span>{data.age} Yrs</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Calendar size={14} />
                  {data.dateOfBirth}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <MapPin size={14} />
                  {data.location}
                </span>
              </div>
              <p className="text-sm text-teal-600 font-medium mt-1">ID: {data.healthId}</p>
            </div>
          </div>

          {/* Network Status */}
          {data.connectedToNetwork && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-700 rounded-full text-sm font-medium">
              <Shield size={14} />
              Connected to Kenya Health Network
            </div>
          )}
        </div>

        {/* Latest Vitals Grid */}
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-gray-50 rounded-xl p-4">
            <p className="text-xs text-gray-500 uppercase mb-1">BP</p>
            <p className="text-xl font-bold text-gray-900">{data.vitals.bp.value}</p>
            <p className="text-xs text-gray-500">{data.vitals.bp.unit}</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <p className="text-xs text-gray-500 uppercase mb-1">Pulse</p>
            <p className="text-xl font-bold text-gray-900">{data.vitals.pulse.value}</p>
            <p className="text-xs text-gray-500">{data.vitals.pulse.unit}</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <p className="text-xs text-gray-500 uppercase mb-1">Temp</p>
            <p className="text-xl font-bold text-gray-900">{data.vitals.temp.value}</p>
            <p className="text-xs text-gray-500">{data.vitals.temp.unit}</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <p className="text-xs text-gray-500 uppercase mb-1">Weight</p>
            <p className="text-xl font-bold text-gray-900">{data.vitals.weight.value}</p>
            <p className="text-xs text-gray-500">{data.vitals.weight.unit}</p>
          </div>
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-3 gap-6">
        {/* Left Column - Medical Progress & Journey */}
        <div className="col-span-2 space-y-6">
          {/* Medical Progress Journey Chart */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Medical Progress Journey</h3>
              <div className="flex items-center gap-2">
                <Activity size={16} className="text-teal-500" />
                <span className="text-sm text-gray-500">Vitals</span>
              </div>
            </div>
            
            {/* Chart */}
            <div className="h-48 flex items-end gap-2">
              {data.timeline.map((point, index) => {
                const height = ((point.value - minValue) / range) * 100;
                const isCurrent = index === data.timeline.length - 1;
                return (
                  <div key={point.month} className="flex-1 flex flex-col items-center gap-1">
                    <div 
                      className={`w-full rounded-t-lg transition-all ${isCurrent ? 'bg-teal-500' : 'bg-teal-200'}`}
                      style={{ height: `${Math.max(height, 10)}%` }}
                    />
                    <span className="text-xs text-gray-500">{point.month}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Case Journey Timeline */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Case Journey</h3>
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              {data.caseJourney.map((step, index) => (
                <div key={index} className="flex items-center shrink-0">
                  <div className="flex flex-col items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      step.completed 
                        ? 'bg-teal-500 text-white' 
                        : 'bg-gray-200 text-gray-400'
                    }`}>
                      {step.completed ? <CheckCircle size={16} /> : <Clock size={16} />}
                    </div>
                    <p className="text-xs text-gray-600 mt-1 text-center w-20">{step.status}</p>
                  </div>
                  {index < data.caseJourney.length - 1 && (
                    <div className={`w-8 h-0.5 mx-1 ${step.completed ? 'bg-teal-500' : 'bg-gray-200'}`} />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Active Case */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                {data.activeCase.status}
              </div>
              <h3 className="text-lg font-semibold text-gray-900">{data.activeCase.title}</h3>
              <span className="text-sm text-gray-500">({data.activeCase.period})</span>
            </div>

            <div className="space-y-4">
              <div className="bg-gray-50 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-teal-500 rounded-full flex items-center justify-center shrink-0">
                    <Activity size={16} className="text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">
                      Diagnosis ({data.activeCase.diagnosis.status})
                    </p>
                    <p className="text-lg font-medium text-teal-700 mt-1">
                      {data.activeCase.diagnosis.name}
                    </p>
                    <p className="text-sm text-gray-600 mt-2">
                      Reason: {data.activeCase.diagnosis.reason}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl p-4">
                <p className="font-medium text-gray-900 mb-1">Supporting</p>
                <p className="text-sm text-gray-600">{data.activeCase.supporting}</p>
              </div>
            </div>
          </div>

          {/* Documents & Results */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Documents & Results</h3>
            <div className="space-y-3">
              {data.documents.map((doc, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                      <FileText size={20} className="text-teal-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{doc.type}</p>
                      <p className="text-sm text-gray-500">{doc.date}</p>
                    </div>
                  </div>
                  <ChevronRight size={20} className="text-gray-400" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column - Alerts & Quick Actions */}
        <div className="space-y-6">
          {/* Alerts & Risks */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Alerts & Risks</h3>
            <div className="space-y-3">
              {data.alerts.map((alert, index) => (
                <div 
                  key={index} 
                  className={`flex items-center gap-3 p-3 rounded-xl border ${getAlertStyle(alert.type)}`}
                >
                  <AlertTriangle size={18} />
                  <span className="font-medium">{alert.name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Shared Data - Placeholder for now */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Shared Data</h3>
            <p className="text-sm text-gray-500">No recent data sharing activity</p>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={() => onNavigate?.('records')}
                className="p-3 bg-gray-50 rounded-xl text-center hover:bg-gray-100 transition-colors"
              >
                <FileText size={20} className="mx-auto mb-2 text-teal-600" />
                <span className="text-sm font-medium text-gray-700">View Records</span>
              </button>
              <button 
                onClick={() => onNavigate?.('share')}
                className="p-3 bg-gray-50 rounded-xl text-center hover:bg-gray-100 transition-colors"
              >
                <Shield size={20} className="mx-auto mb-2 text-teal-600" />
                <span className="text-sm font-medium text-gray-700">Share Data</span>
              </button>
              <button 
                onClick={() => onNavigate?.('emergency')}
                className="p-3 bg-red-50 rounded-xl text-center hover:bg-red-100 transition-colors"
              >
                <AlertTriangle size={20} className="mx-auto mb-2 text-red-600" />
                <span className="text-sm font-medium text-red-700">Emergency</span>
              </button>
              <button 
                onClick={() => onNavigate?.('timeline')}
                className="p-3 bg-gray-50 rounded-xl text-center hover:bg-gray-100 transition-colors"
              >
                <Activity size={20} className="mx-auto mb-2 text-teal-600" />
                <span className="text-sm font-medium text-gray-700">Timeline</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientOverview;
