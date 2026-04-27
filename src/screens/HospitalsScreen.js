import React, { useState } from 'react';
import { 
  MapPin, 
  Phone, 
  Calendar,
  ChevronRight,
  Search,
  Plus,
  CheckCircle2,
  Clock,
  FileText
} from 'lucide-react';
import { patientData } from '../data/store';

const HospitalsScreen = ({ isDesktop }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedHospital, setSelectedHospital] = useState(null);

  const { hospitals, visitTabs } = patientData;

  const filteredHospitals = hospitals.filter(h => 
    h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    h.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getHospitalVisits = (hospitalId) => {
    return visitTabs.filter(v => v.hospitalId === hospitalId);
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  if (selectedHospital) {
    const hospitalVisits = getHospitalVisits(selectedHospital.id);
    
    return (
      <div className="min-h-full bg-gray-50">
        {/* Back Button */}
        <div className="bg-white border-b border-gray-200 px-4 py-4">
          <button 
            onClick={() => setSelectedHospital(null)}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ChevronRight className="rotate-180" size={20} />
            <span>Back to Hospitals</span>
          </button>
        </div>

        <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
          <div className="max-w-4xl mx-auto">
            {/* Hospital Header Card */}
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100 mb-6">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 bg-gradient-to-br from-primary-100 to-primary-200 rounded-2xl flex items-center justify-center text-3xl">
                  {selectedHospital.logo}
                </div>
                <div className="flex-1">
                  <h1 className="text-2xl font-bold text-gray-900 mb-1">{selectedHospital.name}</h1>
                  <p className="text-gray-500 mb-3">{selectedHospital.type} Hospital</p>
                  
                  <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                    <div className="flex items-center gap-1">
                      <MapPin size={16} className="text-primary-500" />
                      {selectedHospital.location}
                    </div>
                    <div className="flex items-center gap-1">
                      <Phone size={16} className="text-primary-500" />
                      {selectedHospital.phone}
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar size={16} className="text-primary-500" />
                      Connected since {formatDate(selectedHospital.connectedSince)}
                    </div>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm font-medium">
                    <CheckCircle2 size={14} />
                    Connected
                  </div>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-white rounded-xl p-4 shadow-soft">
                <p className="text-sm text-gray-500 mb-1">Total Visits</p>
                <p className="text-2xl font-bold text-gray-900">{selectedHospital.visitsCount}</p>
              </div>
              <div className="bg-white rounded-xl p-4 shadow-soft">
                <p className="text-sm text-gray-500 mb-1">Last Visit</p>
                <p className="text-lg font-semibold text-gray-900">{formatDate(selectedHospital.lastVisit)}</p>
              </div>
              <div className="bg-white rounded-xl p-4 shadow-soft">
                <p className="text-sm text-gray-500 mb-1">Status</p>
                <p className="text-lg font-semibold text-emerald-600">Active</p>
              </div>
            </div>

            {/* Visit History */}
            <div className="bg-white rounded-2xl shadow-soft border border-gray-100">
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900">Visit History</h2>
                <p className="text-sm text-gray-500">Your visits to this hospital</p>
              </div>
              
              <div className="divide-y divide-gray-100">
                {hospitalVisits.length > 0 ? (
                  hospitalVisits.map((visit) => (
                    <div key={visit.id} className="p-6 hover:bg-gray-50 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-4">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                            visit.status === 'active' 
                              ? 'bg-amber-100 text-amber-600' 
                              : 'bg-emerald-100 text-emerald-600'
                          }`}>
                            {visit.status === 'active' ? <Clock size={24} /> : <CheckCircle2 size={24} />}
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">{visit.department}</h3>
                            <p className="text-sm text-gray-500">{visit.doctor}</p>
                            <p className="text-sm text-gray-400 mt-1">{formatDate(visit.openedAt)}</p>
                            
                            {visit.status === 'active' && (
                              <div className="mt-2 flex items-center gap-2">
                                <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                                <span className="text-sm text-amber-600 font-medium">Active Visit</span>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">KES {visit.totalCost.toLocaleString()}</p>
                          <p className={`text-sm ${
                            visit.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600'
                          }`}>
                            {visit.paymentStatus === 'paid' ? 'Paid' : 'Balance Due'}
                          </p>
                        </div>
                      </div>
                      
                      <div className="mt-4 flex gap-2">
                        <button className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors">
                          <FileText size={16} />
                          View Records
                        </button>
                        {visit.status === 'active' && (
                          <button className="flex items-center gap-2 px-4 py-2 bg-amber-100 text-amber-700 rounded-lg text-sm font-medium hover:bg-amber-200 transition-colors">
                            <Clock size={16} />
                            View Active Tab
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <FileText size={32} className="text-gray-400" />
                    </div>
                    <p className="text-gray-500">No visits recorded yet</p>
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex gap-3">
              <button className="flex-1 py-3 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 transition-colors">
                Schedule Appointment
              </button>
              <button className="flex-1 py-3 bg-white border-2 border-gray-200 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors flex items-center justify-center gap-2">
                <Phone size={18} />
                Call Hospital
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className={`bg-white border-b border-gray-200 ${isDesktop ? 'px-8 py-6' : 'px-4 py-4'}`}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Connected Hospitals</h1>
            <p className="text-gray-500">Hospitals you have visited or connected with</p>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-xl hover:bg-primary-600 transition-colors">
            <Plus size={20} />
            <span className="hidden sm:inline">Connect Hospital</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search hospitals..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-gray-100 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Hospital List */}
      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-4xl mx-auto space-y-4">
          {filteredHospitals.map((hospital) => (
            <div 
              key={hospital.id}
              onClick={() => setSelectedHospital(hospital)}
              className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100 hover:shadow-medium transition-all cursor-pointer group"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-primary-100 to-primary-200 rounded-2xl flex items-center justify-center text-3xl">
                    {hospital.logo}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 text-lg">{hospital.name}</h3>
                    <p className="text-sm text-gray-500">{hospital.type} Hospital</p>
                    <div className="flex flex-wrap gap-3 mt-2 text-sm text-gray-600">
                      <span className="flex items-center gap-1">
                        <MapPin size={14} className="text-primary-500" />
                        {hospital.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar size={14} className="text-primary-500" />
                        {hospital.visitsCount} visits
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="text-right hidden sm:block">
                    <p className="text-sm text-gray-500">Last visit</p>
                    <p className="text-sm font-medium text-gray-900">{formatDate(hospital.lastVisit)}</p>
                  </div>
                  <ChevronRight size={20} className="text-gray-400 group-hover:text-gray-600 transition-colors" />
                </div>
              </div>
            </div>
          ))}

          {/* Add More Card */}
          <div className="bg-gradient-to-r from-primary-50 to-emerald-50 rounded-2xl p-6 border-2 border-dashed border-primary-200 hover:border-primary-400 transition-colors cursor-pointer">
            <div className="flex items-center justify-center gap-3">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                <Plus size={24} className="text-primary-600" />
              </div>
              <div className="text-center">
                <p className="font-semibold text-primary-800">Connect Another Hospital</p>
                <p className="text-sm text-primary-600">Link your records from any hospital</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HospitalsScreen;
