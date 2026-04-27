import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  Pill,
  Plus,
  AlertTriangle,
  CheckCircle2,
  X,
  Bell,
  User,
  Building2,
  RefreshCw,
  Info
} from 'lucide-react';
import { patientData } from '../data/store';

const MedicationScreen = ({ isDesktop, onBack }) => {
  const [activeTab, setActiveTab] = useState('current');
  const [showAddModal, setShowAddModal] = useState(false);
  const [reminders, setReminders] = useState([]);
  const [doseLog, setDoseLog] = useState({});

  const { healthSummary } = patientData;
  const { medications } = healthSummary;

  // Load reminders from localStorage
  useEffect(() => {
    const savedReminders = localStorage.getItem('origin_medication_reminders');
    if (savedReminders) {
      setReminders(JSON.parse(savedReminders));
    } else {
      // Default reminders for active medications
      const defaultReminders = medications
        .filter(m => m.status === 'active')
        .map(med => ({
          id: med.id,
          enabled: true,
          times: parseFrequency(med.frequency),
          nextDose: calculateNextDose(parseFrequency(med.frequency)[0]),
          warningMinutes: 15
        }));
      setReminders(defaultReminders);
    }

    // Load dose log
    const savedDoseLog = localStorage.getItem('origin_dose_log');
    if (savedDoseLog) {
      setDoseLog(JSON.parse(savedDoseLog));
    }
  }, [medications]);

  // Save reminders to localStorage
  useEffect(() => {
    localStorage.setItem('origin_medication_reminders', JSON.stringify(reminders));
  }, [reminders]);

  // Save dose log
  useEffect(() => {
    localStorage.setItem('origin_dose_log', JSON.stringify(doseLog));
  }, [doseLog]);

  const parseFrequency = (frequency) => {
    const times = [];
    const lowerFreq = frequency.toLowerCase();
    
    if (lowerFreq.includes('morning') || lowerFreq.includes('daily')) {
      times.push('08:00');
    }
    if (lowerFreq.includes('evening') || lowerFreq.includes('twice')) {
      times.push('20:00');
    }
    if (lowerFreq.includes('afternoon') || lowerFreq.includes('three times')) {
      times.push('14:00');
    }
    if (lowerFreq.includes('bedtime') || lowerFreq.includes('night')) {
      times.push('22:00');
    }
    if (lowerFreq.includes('noon')) {
      times.push('12:00');
    }
    
    return times.length > 0 ? times : ['08:00'];
  };

  const calculateNextDose = (timeStr) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const now = new Date();
    const nextDose = new Date();
    nextDose.setHours(hours, minutes, 0, 0);
    
    if (nextDose < now) {
      nextDose.setDate(nextDose.getDate() + 1);
    }
    
    return nextDose.toISOString();
  };

  const formatTime = (timeStr) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const isOverdue = (nextDoseStr) => {
    return new Date() > new Date(nextDoseStr);
  };

  const logDose = (medId) => {
    const today = new Date().toISOString().split('T')[0];
    setDoseLog(prev => ({
      ...prev,
      [medId]: {
        ...(prev[medId] || {}),
        [today]: [...((prev[medId]?.[today]) || []), new Date().toISOString()]
      }
    }));

    // Update next dose
    setReminders(prev => prev.map(r => {
      if (r.id === medId) {
        return {
          ...r,
          nextDose: calculateNextDose(parseFrequency(medications.find(m => m.id === medId)?.frequency)[0])
        };
      }
      return r;
    }));
  };

  const getDosesToday = (medId) => {
    const today = new Date().toISOString().split('T')[0];
    return doseLog[medId]?.[today]?.length || 0;
  };

  const checkDrugInteractions = (medName) => {
    const interactions = [];
    const activeMeds = medications.filter(m => m.status === 'active');
    
    // Check for duplicate medications
    const sameType = activeMeds.filter(m => 
      m.name.toLowerCase() !== medName.toLowerCase() &&
      (m.purpose?.toLowerCase().includes('diabetes') && medName.toLowerCase().includes('metformin'))
    );
    
    if (sameType.length > 0) {
      interactions.push({
        type: 'warning',
        message: 'Multiple diabetes medications detected. Ensure doses are coordinated.',
        meds: sameType.map(m => m.name)
      });
    }
    
    // Check for blood pressure meds
    const bpMeds = activeMeds.filter(m => 
      m.name.toLowerCase().includes('amlodipine') || 
      m.name.toLowerCase().includes('lisinopril') ||
      m.purpose?.toLowerCase().includes('blood pressure')
    );
    
    if (bpMeds.length > 1) {
      interactions.push({
        type: 'info',
        message: 'Multiple blood pressure medications. Monitor BP regularly.',
        meds: bpMeds.map(m => m.name)
      });
    }
    
    return interactions;
  };

  const currentMedications = medications.filter(m => m.status === 'active');
  const pastMedications = medications.filter(m => m.status !== 'active');

  const renderMedicationCard = (med) => {
    const reminder = reminders.find(r => r.id === med.id);
    const nextDose = reminder?.nextDose;
    const dosesToday = getDosesToday(med.id);
    const expectedDoses = parseFrequency(med.frequency).length;
    const isDoneForToday = dosesToday >= expectedDoses;
    const interactions = checkDrugInteractions(med.name);
    const needsRefill = med.refills === 0 && med.status === 'active';

    return (
      <div 
        key={med.id}
        className={`bg-white rounded-xl p-5 shadow-soft border ${
          isDoneForToday ? 'border-green-200' : 'border-gray-100'
        } hover:shadow-medium transition-all`}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              isDoneForToday ? 'bg-green-100' : 'bg-primary-100'
            }`}>
              {isDoneForToday ? (
                <CheckCircle2 size={24} className="text-green-600" />
              ) : (
                <Pill size={24} className="text-primary-600" />
              )}
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">{med.name}</h3>
              <p className="text-sm text-gray-500">{med.dosage} • {med.frequency}</p>
              <p className="text-xs text-gray-400 mt-1">{med.purpose}</p>
              
              {interactions.length > 0 && (
                <div className="mt-2 space-y-1">
                  {interactions.map((interaction, idx) => (
                    <div 
                      key={idx}
                      className={`flex items-center gap-1 text-xs ${
                        interaction.type === 'warning' ? 'text-amber-600' : 'text-blue-600'
                      }`}
                    >
                      <AlertTriangle size={12} />
                      {interaction.message}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          
          <div className="text-right">
            {needsRefill ? (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">
                <RefreshCw size={12} />
                Refill needed
              </span>
            ) : med.refills > 0 ? (
              <span className="text-xs text-gray-500">
                {med.refills} refills left
              </span>
            ) : null}
          </div>
        </div>

        {/* Reminder Section */}
        {med.status === 'active' && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Bell size={16} className="text-gray-400" />
                  <span className="text-sm text-gray-600">
                    {parseFrequency(med.frequency).map(t => formatTime(t)).join(', ')}
                  </span>
                </div>
                
                {nextDose && !isDoneForToday && (
                  <span className={`text-sm ${isOverdue(nextDose) ? 'text-red-600 font-medium' : 'text-gray-500'}`}>
                    {isOverdue(nextDose) ? 'Overdue' : `Next: ${formatTime(new Date(nextDose).toTimeString().slice(0, 5))}`}
                  </span>
                )}
                
                {isDoneForToday && (
                  <span className="text-sm text-green-600 flex items-center gap-1">
                    <CheckCircle2 size={14} />
                    Done for today
                  </span>
                )}
              </div>
              
              {!isDoneForToday && (
                <button
                  onClick={() => logDose(med.id)}
                  className="px-4 py-2 bg-primary-500 text-white rounded-lg text-sm font-medium hover:bg-primary-600 flex items-center gap-2"
                >
                  <CheckCircle2 size={16} />
                  Take Now
                </button>
              )}
            </div>
          </div>
        )}

        {/* Prescribed by */}
        <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <User size={12} />
            {med.prescribedBy}
          </span>
          <span className="flex items-center gap-1">
            <Building2 size={12} />
            {med.prescribedAt}
          </span>
        </div>
      </div>
    );
  };

  const renderAddMedicationModal = () => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Add Medication</h2>
            <button 
              onClick={() => setShowAddModal(false)}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              <X size={20} />
            </button>
          </div>
        </div>
        
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Medication Name
            </label>
            <input
              type="text"
              placeholder="e.g., Metformin"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Dosage
            </label>
            <input
              type="text"
              placeholder="e.g., 500mg"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Frequency
            </label>
            <select className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500">
              <option>Once daily</option>
              <option>Twice daily</option>
              <option>Three times daily</option>
              <option>Every morning</option>
              <option>Every evening</option>
              <option>As needed</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Prescribing Doctor
            </label>
            <input
              type="text"
              placeholder="e.g., Dr. Kimani"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          
          <div className="bg-blue-50 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <Info size={18} className="text-blue-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-blue-700">
                You can also upload a prescription and we'll auto-detect medications using OCR.
              </p>
            </div>
          </div>
        </div>
        
        <div className="p-6 border-t border-gray-200">
          <button
            onClick={() => setShowAddModal(false)}
            className="w-full py-3 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600"
          >
            Add Medication
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className={`bg-white border-b border-gray-200 ${isDesktop ? 'px-8 py-6' : 'px-4 py-4'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {onBack && (
              <button 
                onClick={onBack}
                className="p-2 hover:bg-gray-100 rounded-xl"
              >
                <ChevronLeft size={24} />
              </button>
            )}
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Medications</h1>
              <p className="text-gray-500">Track and manage your prescriptions</p>
            </div>
          </div>
          <button 
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600"
          >
            <Plus size={20} />
            Add
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-6 bg-gray-100 p-1 rounded-xl w-fit">
          {['current', 'past'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                activeTab === tab
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)} ({tab === 'current' ? currentMedications.length : pastMedications.length})
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-3xl mx-auto space-y-4">
          {activeTab === 'current' && currentMedications.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle size={20} className="text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-amber-800">Medication Reminders Active</p>
                  <p className="text-sm text-amber-700 mt-1">
                    You have {currentMedications.length} active medications. 
                    {currentMedications.filter(m => getDosesToday(m.id) < parseFrequency(m.frequency).length).length} pending doses today.
                  </p>
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'current' ? (
            currentMedications.length > 0 ? (
              currentMedications.map(renderMedicationCard)
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Pill size={32} className="text-gray-400" />
                </div>
                <p className="text-gray-500">No active medications</p>
                <button 
                  onClick={() => setShowAddModal(true)}
                  className="mt-4 text-primary-600 font-medium hover:underline"
                >
                  Add your first medication
                </button>
              </div>
            )
          ) : (
            pastMedications.length > 0 ? (
              pastMedications.map(med => (
                <div 
                  key={med.id}
                  className="bg-gray-50 rounded-xl p-5 border border-gray-200 opacity-70"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-gray-200 rounded-xl flex items-center justify-center">
                        <Pill size={20} className="text-gray-500" />
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-700">{med.name}</h3>
                        <p className="text-sm text-gray-500">{med.dosage}</p>
                      </div>
                    </div>
                    <span className="text-xs text-gray-500">
                      {med.endDate ? `Ended ${formatDate(med.endDate)}` : 'Completed'}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12">
                <p className="text-gray-500">No past medications</p>
              </div>
            )
          )}
        </div>
      </div>

      {showAddModal && renderAddMedicationModal()}
    </div>
  );
};

export default MedicationScreen;
