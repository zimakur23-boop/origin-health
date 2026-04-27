import React from 'react';
import { getEmergencyData } from '../data/store';
import { ChevronLeft, Heart, AlertTriangle, Pill, Phone, Droplet, User } from 'lucide-react';

const EmergencyScreen = ({ onClose }) => {
  const emergencyData = getEmergencyData();

  return (
    <div className="min-h-full bg-red-600 flex flex-col">
      {/* Header */}
      <div className="px-4 py-4 safe-top">
        <button 
          onClick={onClose}
          className="p-2 -ml-2 rounded-full hover:bg-white/10 transition-colors text-white"
        >
          <ChevronLeft size={24} />
        </button>
      </div>

      {/* Emergency Title */}
      <div className="px-4 pb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
            <Heart size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Emergency Access</h1>
            <p className="text-red-100 text-sm">Critical medical information</p>
          </div>
        </div>
      </div>

      {/* Emergency Content */}
      <div className="flex-1 bg-gray-50 rounded-t-3xl px-4 py-6 overflow-y-auto">
        {/* Critical Info Cards */}
        <div className="space-y-4">
          {/* Blood Type */}
          <div className="bg-white rounded-xl p-4 flex items-center gap-4 border-l-4 border-red-500">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
              <Droplet size={24} className="text-red-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide">Blood Type</p>
              <p className="text-2xl font-bold text-gray-900">{emergencyData.bloodType || 'Unknown'}</p>
            </div>
          </div>

          {/* Allergies */}
          <div className="bg-white rounded-xl p-4 flex items-start gap-4 border-l-4 border-orange-500">
            <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
              <AlertTriangle size={24} className="text-orange-600" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Allergies</p>
              <p className="text-lg font-semibold text-gray-900">{emergencyData.allergies}</p>
            </div>
          </div>

          {/* Medical Conditions */}
          <div className="bg-white rounded-xl p-4 flex items-start gap-4 border-l-4 border-blue-500">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
              <Heart size={24} className="text-blue-600" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Medical Conditions</p>
              <p className="text-lg font-semibold text-gray-900">{emergencyData.conditions}</p>
            </div>
          </div>

          {/* Current Medications */}
          <div className="bg-white rounded-xl p-4 flex items-start gap-4 border-l-4 border-green-500">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
              <Pill size={24} className="text-green-600" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Current Medications</p>
              <p className="text-base text-gray-900">{emergencyData.currentMedications}</p>
            </div>
          </div>

          {/* Emergency Contact */}
          <div className="bg-white rounded-xl p-4 flex items-start gap-4 border-l-4 border-purple-500">
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
              <User size={24} className="text-purple-600" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Emergency Contact</p>
              <p className="text-lg font-semibold text-gray-900">{emergencyData.emergencyContact.name}</p>
              <p className="text-sm text-gray-600">{emergencyData.emergencyContact.relationship}</p>
              <a 
                href={`tel:${emergencyData.emergencyContact.phone}`}
                className="inline-flex items-center gap-2 mt-2 text-purple-600 font-medium text-sm"
              >
                <Phone size={16} />
                {emergencyData.emergencyContact.phone}
              </a>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="mt-6 p-4 bg-yellow-50 rounded-xl border border-yellow-200">
          <p className="text-xs text-yellow-800 text-center">
            <strong>Important:</strong> This information is provided in case of emergency. 
            Always verify with the patient when possible.
          </p>
        </div>

        <div className="h-4"></div>
      </div>
    </div>
  );
};

export default EmergencyScreen;
