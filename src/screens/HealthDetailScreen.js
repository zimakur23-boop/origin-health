import React from 'react';
import { 
  ChevronLeft, 
  Heart, 
  AlertTriangle, 
  Pill, 
  Stethoscope,
  Calendar,
  User,
  Building2,
  Phone,
  FileText,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { patientData } from '../data/store';

const HealthDetailScreen = ({ category, isDesktop, onBack, onBookAppointment }) => {
  const { healthSummary } = patientData;

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-GB', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric' 
    });
  };

  const getCategoryIcon = () => {
    switch (category) {
      case 'conditions':
        return { icon: Heart, color: 'bg-red-100 text-red-600', title: 'Medical Conditions' };
      case 'allergies':
        return { icon: AlertTriangle, color: 'bg-amber-100 text-amber-600', title: 'Allergies' };
      case 'medications':
        return { icon: Pill, color: 'bg-blue-100 text-blue-600', title: 'Medications' };
      case 'surgeries':
        return { icon: Stethoscope, color: 'bg-purple-100 text-purple-600', title: 'Surgeries' };
      default:
        return { icon: Heart, color: 'bg-primary-100 text-primary-600', title: 'Health Details' };
    }
  };

  const { icon: Icon, color, title } = getCategoryIcon();
  const items = healthSummary[category] || [];

  const renderConditionDetail = (condition) => (
    <div className="space-y-6">
      {/* Diagnosis Info */}
      <div className="bg-gray-50 rounded-xl p-5">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <FileText size={18} className="text-primary-600" />
          Diagnosis Information
        </h3>
        <div className="grid gap-4">
          <div className="flex items-start gap-3">
            <User size={16} className="text-gray-400 mt-1" />
            <div>
              <p className="text-sm text-gray-500">Diagnosed By</p>
              <p className="font-medium text-gray-900">{condition.diagnosedBy}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Building2 size={16} className="text-gray-400 mt-1" />
            <div>
              <p className="text-sm text-gray-500">Hospital/Clinic</p>
              <p className="font-medium text-gray-900">{condition.diagnosedAt}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Calendar size={16} className="text-gray-400 mt-1" />
            <div>
              <p className="text-sm text-gray-500">Date Diagnosed</p>
              <p className="font-medium text-gray-900">{formatDate(condition.diagnosedDate)}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Stethoscope size={16} className="text-gray-400 mt-1" />
            <div>
              <p className="text-sm text-gray-500">Department</p>
              <p className="font-medium text-gray-900">{condition.department}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Symptoms */}
      {condition.symptoms && (
        <div>
          <h3 className="font-semibold text-gray-900 mb-3">Symptoms at Diagnosis</h3>
          <div className="flex flex-wrap gap-2">
            {condition.symptoms.map((symptom, idx) => (
              <span key={idx} className="px-3 py-1.5 bg-amber-50 text-amber-700 rounded-lg text-sm font-medium">
                {symptom}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Treatment Plan */}
      {condition.treatmentPlan && (
        <div className="bg-blue-50 rounded-xl p-5">
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <Heart size={18} className="text-blue-600" />
            Treatment Plan
          </h3>
          <p className="text-gray-700">{condition.treatmentPlan}</p>
          {condition.medications && (
            <div className="mt-3">
              <p className="text-sm text-gray-500 mb-2">Current Medications:</p>
              <ul className="space-y-1">
                {condition.medications.map((med, idx) => (
                  <li key={idx} className="text-sm text-gray-700 flex items-center gap-2">
                    <Pill size={14} className="text-blue-500" />
                    {med}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Follow-up */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-green-50 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 size={18} className="text-green-600" />
            <p className="text-sm text-gray-500">Last Checkup</p>
          </div>
          <p className="font-semibold text-gray-900">
            {condition.lastCheckup ? formatDate(condition.lastCheckup) : 'N/A'}
          </p>
        </div>
        <div className="bg-primary-50 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Calendar size={18} className="text-primary-600" />
            <p className="text-sm text-gray-500">Next Appointment</p>
          </div>
          <p className="font-semibold text-gray-900">
            {condition.nextAppointment ? formatDate(condition.nextAppointment) : 'Not scheduled'}
          </p>
        </div>
      </div>

      {/* Doctor's Notes */}
      {condition.notes && (
        <div className="bg-gray-50 rounded-xl p-5">
          <h3 className="font-semibold text-gray-900 mb-2">Doctor's Notes</h3>
          <p className="text-gray-600 italic">"{condition.notes}"</p>
        </div>
      )}

      {/* Book Appointment Button */}
      {condition.nextAppointment && (
        <button
          onClick={() => onBookAppointment && onBookAppointment(condition.diagnosedAt, condition.department)}
          className="w-full py-3 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 flex items-center justify-center gap-2"
        >
          <Calendar size={20} />
          Book Follow-up Appointment
        </button>
      )}
    </div>
  );

  const renderAllergyDetail = (allergy) => (
    <div className="space-y-6">
      {/* Severity Alert */}
      <div className={`rounded-xl p-5 ${allergy.severity === 'Severe' ? 'bg-red-50 border border-red-200' : 'bg-amber-50 border border-amber-200'}`}>
        <div className="flex items-center gap-3 mb-3">
          <AlertCircle size={24} className={allergy.severity === 'Severe' ? 'text-red-600' : 'text-amber-600'} />
          <div>
            <p className={`font-bold ${allergy.severity === 'Severe' ? 'text-red-700' : 'text-amber-700'}`}>
              {allergy.severity} Allergy
            </p>
            <p className="text-sm text-gray-500">Diagnosed {formatDate(allergy.diagnosedDate)}</p>
          </div>
        </div>
        <p className="text-gray-700">{allergy.reaction}</p>
      </div>

      {/* Diagnosis Info */}
      <div className="bg-gray-50 rounded-xl p-5">
        <h3 className="font-semibold text-gray-900 mb-4">Diagnosis Information</h3>
        <div className="grid gap-3">
          <div className="flex items-start gap-3">
            <User size={16} className="text-gray-400 mt-1" />
            <div>
              <p className="text-sm text-gray-500">Diagnosed By</p>
              <p className="font-medium text-gray-900">{allergy.diagnosedBy}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Building2 size={16} className="text-gray-400 mt-1" />
            <div>
              <p className="text-sm text-gray-500">Hospital</p>
              <p className="font-medium text-gray-900">{allergy.diagnosedAt}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Emergency Action */}
      <div className="bg-red-500 text-white rounded-xl p-5">
        <h3 className="font-bold mb-2 flex items-center gap-2">
          <AlertTriangle size={20} />
          Emergency Action Required
        </h3>
        <p className="text-red-100">{allergy.emergencyAction}</p>
      </div>

      {/* Safe Alternatives */}
      {allergy.alternatives && (
        <div>
          <h3 className="font-semibold text-gray-900 mb-3">Safe Alternatives</h3>
          <div className="flex flex-wrap gap-2">
            {allergy.alternatives.map((alt, idx) => (
              <span key={idx} className="px-3 py-1.5 bg-green-50 text-green-700 rounded-lg text-sm font-medium">
                {alt}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderMedicationDetail = (medication) => (
    <div className="space-y-6">
      {/* Prescription Info */}
      <div className="bg-blue-50 rounded-xl p-5">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <FileText size={18} className="text-blue-600" />
          Prescription Details
        </h3>
        <div className="grid gap-3">
          <div className="flex justify-between">
            <span className="text-gray-500">Dosage</span>
            <span className="font-medium text-gray-900">{medication.dosage}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Frequency</span>
            <span className="font-medium text-gray-900">{medication.frequency}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Started</span>
            <span className="font-medium text-gray-900">{formatDate(medication.startDate)}</span>
          </div>
          {medication.endDate && (
            <div className="flex justify-between">
              <span className="text-gray-500">Ended</span>
              <span className="font-medium text-gray-900">{formatDate(medication.endDate)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-gray-500">Status</span>
            <span className={`font-medium ${medication.status === 'active' ? 'text-green-600' : 'text-gray-600'}`}>
              {medication.status === 'active' ? 'Active' : 'Completed'}
            </span>
          </div>
        </div>
      </div>

      {/* Prescribing Doctor */}
      <div className="bg-gray-50 rounded-xl p-5">
        <h3 className="font-semibold text-gray-900 mb-3">Prescribed By</h3>
        <div className="flex items-start gap-3">
          <User size={16} className="text-gray-400 mt-1" />
          <div>
            <p className="font-medium text-gray-900">{medication.prescribedBy}</p>
            <p className="text-sm text-gray-500">{medication.prescribedAt}</p>
          </div>
        </div>
      </div>

      {/* Purpose & Side Effects */}
      {medication.purpose && (
        <div>
          <h3 className="font-semibold text-gray-900 mb-2">Purpose</h3>
          <p className="text-gray-600">{medication.purpose}</p>
        </div>
      )}

      {medication.sideEffects && medication.sideEffects.length > 0 && (
        <div className="bg-amber-50 rounded-xl p-5">
          <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
            <AlertTriangle size={18} className="text-amber-600" />
            Possible Side Effects
          </h3>
          <ul className="list-disc list-inside text-gray-700 space-y-1">
            {medication.sideEffects.map((effect, idx) => (
              <li key={idx}>{effect}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Refill Info */}
      {medication.status === 'active' && (
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-primary-50 rounded-xl p-4">
            <p className="text-sm text-gray-500 mb-1">Remaining Refills</p>
            <p className="text-2xl font-bold text-primary-600">{medication.refills}</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <p className="text-sm text-gray-500 mb-1">Next Refill</p>
            <p className="font-semibold text-gray-900">
              {medication.nextRefill ? formatDate(medication.nextRefill) : 'N/A'}
            </p>
          </div>
        </div>
      )}

      {/* Contact Doctor Button */}
      {medication.status === 'active' && (
        <button
          onClick={() => onBookAppointment && onBookAppointment(medication.prescribedAt)}
          className="w-full py-3 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 flex items-center justify-center gap-2"
        >
          <Phone size={20} />
          Contact Prescribing Doctor
        </button>
      )}
    </div>
  );

  const renderSurgeryDetail = (surgery) => (
    <div className="space-y-6">
      {/* Surgery Info */}
      <div className="bg-purple-50 rounded-xl p-5">
        <h3 className="font-semibold text-gray-900 mb-4">Surgery Details</h3>
        <div className="grid gap-3">
          <div className="flex justify-between">
            <span className="text-gray-500">Date</span>
            <span className="font-medium text-gray-900">{formatDate(surgery.date)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Hospital</span>
            <span className="font-medium text-gray-900">{surgery.hospital}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Surgeon</span>
            <span className="font-medium text-gray-900">{surgery.surgeon}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Anesthesia</span>
            <span className="font-medium text-gray-900">{surgery.anesthesia}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Duration</span>
            <span className="font-medium text-gray-900">{surgery.duration}</span>
          </div>
        </div>
      </div>

      {/* Notes */}
      {surgery.notes && (
        <div className="bg-gray-50 rounded-xl p-5">
          <h3 className="font-semibold text-gray-900 mb-2">Notes</h3>
          <p className="text-gray-600">{surgery.notes}</p>
        </div>
      )}

      {/* Follow-up Status */}
      <div className="flex items-center gap-3 p-4 bg-green-50 rounded-xl">
        <CheckCircle2 size={24} className="text-green-600" />
        <div>
          <p className="font-semibold text-gray-900">Follow-up Status</p>
          <p className="text-gray-600">{surgery.followUp}</p>
        </div>
      </div>
    </div>
  );

  const renderItemDetail = (item) => {
    switch (category) {
      case 'conditions':
        return renderConditionDetail(item);
      case 'allergies':
        return renderAllergyDetail(item);
      case 'medications':
        return renderMedicationDetail(item);
      case 'surgeries':
        return renderSurgeryDetail(item);
      default:
        return null;
    }
  };

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className={`bg-white border-b border-gray-200 ${isDesktop ? 'px-8 py-6' : 'px-4 py-4'}`}>
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="p-2 hover:bg-gray-100 rounded-xl"
          >
            <ChevronLeft size={24} />
          </button>
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center`}>
              <Icon size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
              <p className="text-gray-500">{items.length} {items.length === 1 ? 'item' : 'items'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-3xl mx-auto space-y-4">
          {items.map((item, index) => (
            <div key={item.id} className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">{item.name}</h2>
                {item.severity && (
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    item.severity === 'Severe' 
                      ? 'bg-red-100 text-red-700' 
                      : item.severity === 'Moderate'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-green-100 text-green-700'
                  }`}>
                    {item.severity}
                  </span>
                )}
                {item.status && (
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    item.status === 'active' || item.status === 'Managed'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}>
                    {item.status === 'active' ? 'Active' : item.status}
                  </span>
                )}
              </div>
              
              {renderItemDetail(item)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HealthDetailScreen;
