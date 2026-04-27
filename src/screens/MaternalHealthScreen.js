import React, { useState } from 'react';
import Header from '../components/Header';
import { 
  Baby, Calendar, AlertCircle, CheckCircle, 
  Users, Phone, Plus, ChevronRight,
  Activity, Stethoscope, Pill, Clock, Shield
} from 'lucide-react';

/**
 * Maternal Health Screen
 * For Community Health Volunteers (CHVs) tracking expectant mothers
 * Based on Mama's Hub / Open Health Stack model
 * 
 * Features:
 * - Pregnancy registration
 * - ANC visit tracking
 * - Risk assessment
 * - Offline-first design
 * - CHV workflow optimization
 */

const MaternalHealthScreen = ({ onNavigate }) => {
  const [selectedMother, setSelectedMother] = useState(null);

  // Mock data - expectant mothers in CHV's area
  const mothers = [
    {
      id: 'M-001',
      name: 'Mary Wanjiku',
      age: 28,
      healthId: 'ORIGIN-KE-123456789',
      gestationalAge: 28, // weeks
      dueDate: '2024-05-15',
      riskLevel: 'low',
      phone: '+254 712 345 678',
      location: 'Kibera, Zone 5',
      gravida: 2, // number of pregnancies
      para: 1, // number of births
      lastANC: '2024-02-10',
      nextANC: '2024-03-10',
      visitsCompleted: 3,
      totalVisitsRequired: 8,
      recentSymptoms: [],
      bloodGroup: 'O+',
      hivStatus: 'negative',
      ttVaccination: 2, // doses
      ironSupplements: true,
      chvNotes: 'Doing well, eating properly, attending all appointments'
    },
    {
      id: 'M-002',
      name: 'Grace Akinyi',
      age: 19,
      healthId: 'ORIGIN-KE-987654321',
      gestationalAge: 32,
      dueDate: '2024-04-20',
      riskLevel: 'high',
      phone: '+254 723 456 789',
      location: 'Kibera, Zone 3',
      gravida: 1,
      para: 0,
      lastANC: '2024-02-05',
      nextANC: '2024-02-26', // overdue!
      visitsCompleted: 2,
      totalVisitsRequired: 8,
      recentSymptoms: ['headache', 'swelling'],
      bloodGroup: 'B+',
      hivStatus: 'negative',
      ttVaccination: 1,
      ironSupplements: true,
      chvNotes: 'Teenage pregnancy, needs extra support. Missed last appointment.',
      riskFactors: ['teenage_pregnancy', 'missed_appointment']
    },
    {
      id: 'M-003',
      name: 'Jane Muthoni',
      age: 35,
      healthId: 'ORIGIN-KE-456789123',
      gestationalAge: 36,
      dueDate: '2024-03-25',
      riskLevel: 'medium',
      phone: '+254 734 567 890',
      location: 'Kibera, Zone 7',
      gravida: 4,
      para: 3,
      lastANC: '2024-02-15',
      nextANC: '2024-03-01',
      visitsCompleted: 6,
      totalVisitsRequired: 8,
      recentSymptoms: [],
      bloodGroup: 'A+',
      hivStatus: 'positive', // on ART
      ttVaccination: 5,
      ironSupplements: true,
      chvNotes: 'HIV+ but on ART, viral load undetectable. Doing well.'
    }
  ];

  const riskConfig = {
    low: { color: 'green', label: 'Low Risk', bg: 'bg-green-100', text: 'text-green-700' },
    medium: { color: 'yellow', label: 'Medium Risk', bg: 'bg-yellow-100', text: 'text-yellow-700' },
    high: { color: 'red', label: 'High Risk', bg: 'bg-red-100', text: 'text-red-700' }
  };

  const stats = {
    totalMothers: mothers.length,
    highRisk: mothers.filter(m => m.riskLevel === 'high').length,
    dueThisMonth: 1,
    overdueANC: mothers.filter(m => new Date(m.nextANC) < new Date()).length
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header 
        title="Maternal Health" 
        onNavigate={onNavigate}
        showBack={true}
      />

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Hero Section */}
        <div className="bg-gradient-to-br from-pink-500 to-rose-600 rounded-2xl p-6 text-white mb-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
              <Baby size={28} className="text-white" />
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold">Maternal Health Program</h2>
              <p className="text-white/90 text-sm">
                Community Health Volunteer (CHV) Dashboard
              </p>
            </div>
            <button 
              onClick={() => alert('Register new mother - coming soon')}
              className="flex items-center gap-2 px-4 py-2 bg-white text-rose-600 rounded-xl font-medium hover:bg-white/90 transition-all"
            >
              <Plus size={18} />
              Register Mother
            </button>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-4 gap-3 mt-4 pt-4 border-t border-white/20">
            {[
              { label: 'Registered Mothers', value: stats.totalMothers, icon: Users },
              { label: 'High Risk Cases', value: stats.highRisk, icon: AlertCircle, alert: true },
              { label: 'Due This Month', value: stats.dueThisMonth, icon: Calendar },
              { label: 'Overdue ANC', value: stats.overdueANC, icon: Clock, alert: stats.overdueANC > 0 }
            ].map((stat, idx) => (
              <div key={idx} className={`p-3 rounded-xl ${stat.alert ? 'bg-white/20' : 'bg-white/10'}`}>
                <div className="flex items-center gap-2 mb-1">
                  <stat.icon size={16} className="text-white/80" />
                  <span className="text-xs text-white/80">{stat.label}</span>
                </div>
                <p className={`text-2xl font-bold ${stat.alert ? 'text-white' : 'text-white'}`}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Alerts Section */}
        {(stats.overdueANC > 0 || stats.highRisk > 0) && (
          <div className="space-y-3 mb-6">
            {mothers.filter(m => new Date(m.nextANC) < new Date()).map(mother => (
              <div key={mother.id} className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-4">
                <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center shrink-0">
                  <AlertCircle size={20} className="text-red-600" />
                </div>
                <div className="flex-1">
                  <h4 className="font-medium text-red-900">
                    Overdue ANC: {mother.name}
                  </h4>
                  <p className="text-sm text-red-700">
                    Was due on {new Date(mother.nextANC).toLocaleDateString()}. 
                    {mother.gestationalAge} weeks pregnant.
                  </p>
                </div>
                <button className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-all">
                  Contact
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Mothers List */}
        <div className="bg-white rounded-2xl border border-gray-100">
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Expectant Mothers</h3>
              <div className="flex gap-2">
                <button className="px-3 py-1.5 text-sm bg-rose-50 text-rose-600 rounded-lg font-medium">
                  All ({mothers.length})
                </button>
                <button className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 rounded-lg">
                  High Risk ({stats.highRisk})
                </button>
              </div>
            </div>
            
            <div className="flex gap-4 text-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-green-500"></span>
                <span className="text-gray-600">Low Risk</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-yellow-500"></span>
                <span className="text-gray-600">Medium Risk</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-500"></span>
                <span className="text-gray-600">High Risk</span>
              </div>
            </div>
          </div>

          <div className="divide-y divide-gray-100">
            {mothers.map(mother => {
              const risk = riskConfig[mother.riskLevel];
              const isOverdue = new Date(mother.nextANC) < new Date();
              
              return (
                <div 
                  key={mother.id}
                  onClick={() => setSelectedMother(mother)}
                  className="p-6 hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${risk.bg}`}>
                      <Baby size={24} className={risk.text} />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h4 className="font-medium text-gray-900">{mother.name}</h4>
                          <p className="text-sm text-gray-500">
                            {mother.age} years • {mother.location}
                          </p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${risk.bg} ${risk.text}`}>
                          {risk.label}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4 text-sm mb-3">
                        <div>
                          <p className="text-gray-500">Gestational Age</p>
                          <p className="font-medium text-gray-900">{mother.gestationalAge} weeks</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Due Date</p>
                          <p className="font-medium text-gray-900">
                            {new Date(mother.dueDate).toLocaleDateString('en-GB', { 
                              day: 'numeric', 
                              month: 'short' 
                            })}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500">ANC Progress</p>
                          <p className={`font-medium ${mother.visitsCompleted >= 4 ? 'text-green-600' : 'text-yellow-600'}`}>
                            {mother.visitsCompleted}/{mother.totalVisitsRequired} visits
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm">
                        <span className="flex items-center gap-1 text-gray-600">
                          <Calendar size={14} />
                          Last ANC: {new Date(mother.lastANC).toLocaleDateString('en-GB')}
                        </span>
                        <span className={`flex items-center gap-1 ${isOverdue ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
                          <Clock size={14} />
                          Next ANC: {new Date(mother.nextANC).toLocaleDateString('en-GB')}
                          {isOverdue && ' (Overdue!)'}
                        </span>
                      </div>
                      
                      {mother.recentSymptoms.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {mother.recentSymptoms.map((symptom, i) => (
                            <span key={i} className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded text-xs capitalize">
                              {symptom}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    <ChevronRight size={20} className="text-gray-400 shrink-0 mt-2" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Reference Card */}
        <div className="mt-6 bg-blue-50 rounded-2xl p-6">
          <h4 className="font-semibold text-blue-900 mb-4 flex items-center gap-2">
            <Shield size={20} />
            ANC Visit Schedule (Focused Antenatal Care)
          </h4>
          <div className="grid grid-cols-4 gap-4">
            {[
              { visit: '1st', timing: 'Before 12 weeks', tests: 'Full workup, HIV test, blood group' },
              { visit: '2nd', timing: '20-24 weeks', tests: 'Ultrasound, BP monitoring' },
              { visit: '3rd', timing: '26-28 weeks', tests: 'Hb, TT vaccination' },
              { visit: '4th+', timing: 'Monthly until delivery', tests: 'Routine monitoring' }
            ].map((v, i) => (
              <div key={i} className="bg-white rounded-xl p-4">
                <p className="font-medium text-blue-900 mb-1">{v.visit} Visit</p>
                <p className="text-sm text-gray-600 mb-2">{v.timing}</p>
                <p className="text-xs text-gray-500">{v.tests}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Mother Detail Modal */}
      {selectedMother && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 sticky top-0 bg-white rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${riskConfig[selectedMother.riskLevel].bg}`}>
                    <Baby size={24} className={riskConfig[selectedMother.riskLevel].text} />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">{selectedMother.name}</h3>
                    <p className="text-sm text-gray-500">ID: {selectedMother.healthId}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedMother(null)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  ×
                </button>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Age</p>
                  <p className="font-medium text-gray-900">{selectedMother.age} years</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Phone</p>
                  <p className="font-medium text-gray-900">{selectedMother.phone}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Location</p>
                  <p className="font-medium text-gray-900">{selectedMother.location}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Blood Group</p>
                  <p className="font-medium text-gray-900">{selectedMother.bloodGroup}</p>
                </div>
              </div>
              
              {/* Pregnancy Details */}
              <div className="p-4 bg-rose-50 rounded-xl">
                <h4 className="font-medium text-rose-900 mb-3">Pregnancy Details</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-rose-600">Gestational Age</p>
                    <p className="font-bold text-rose-900">{selectedMother.gestationalAge} weeks</p>
                  </div>
                  <div>
                    <p className="text-sm text-rose-600">Due Date</p>
                    <p className="font-bold text-rose-900">
                      {new Date(selectedMother.dueDate).toLocaleDateString('en-GB')}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-rose-600">Gravida/Para</p>
                    <p className="font-bold text-rose-900">G{selectedMother.gravida}P{selectedMother.para}</p>
                  </div>
                </div>
              </div>
              
              {/* Clinical Info */}
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Clinical Information</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <Activity size={18} className="text-gray-500" />
                      <span className="text-gray-700">HIV Status</span>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      selectedMother.hivStatus === 'negative' 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-blue-100 text-blue-700'
                    }`}>
                      {selectedMother.hivStatus === 'negative' ? 'Negative' : 'Positive (on ART)'}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <Shield size={18} className="text-gray-500" />
                      <span className="text-gray-700">TT Vaccination</span>
                    </div>
                    <span className="font-medium text-gray-900">
                      {selectedMother.ttVaccination} doses
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <Pill size={18} className="text-gray-500" />
                      <span className="text-gray-700">Iron Supplements</span>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      selectedMother.ironSupplements 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {selectedMother.ironSupplements ? 'Taking' : 'Not Taking'}
                    </span>
                  </div>
                </div>
              </div>
              
              {/* CHV Notes */}
              <div className="p-4 bg-yellow-50 rounded-xl">
                <h4 className="font-medium text-yellow-900 mb-2">CHV Notes</h4>
                <p className="text-sm text-yellow-800">{selectedMother.chvNotes}</p>
              </div>
              
              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t border-gray-100">
                <button className="flex-1 flex items-center justify-center gap-2 p-3 bg-rose-600 text-white rounded-xl font-medium hover:bg-rose-700 transition-all">
                  <Stethoscope size={18} />
                  Record ANC Visit
                </button>
                <button className="flex-1 flex items-center justify-center gap-2 p-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-all">
                  <Phone size={18} />
                  Call Mother
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaternalHealthScreen;
