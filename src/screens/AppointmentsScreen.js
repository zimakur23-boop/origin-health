import React, { useState } from 'react';
import { 
  ChevronLeft, 
  Calendar, 
  Clock, 
  MapPin, 
  Stethoscope,
  Search,
  ChevronRight,
  Plus,
  CheckCircle2,
  Video,
  Building2,
  Phone,
  ExternalLink
} from 'lucide-react';
import { patientData } from '../data/store';

const AppointmentsScreen = ({ isDesktop, onBack }) => {
  const [activeTab, setActiveTab] = useState('upcoming');
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const { hospitals } = patientData;

  // Mock appointments data
  const appointments = {
    upcoming: [
      {
        id: 1,
        hospital: 'Nairobi Hospital',
        logo: '🏥',
        department: 'Cardiology',
        doctor: 'Dr. James Kimani',
        date: '2024-12-30',
        time: '10:00 AM',
        type: 'in-person',
        status: 'confirmed',
        address: 'Argwings Kodhek Rd, Nairobi'
      },
      {
        id: 2,
        hospital: 'Aga Khan University Hospital',
        logo: '🏨',
        department: 'General Checkup',
        doctor: 'Dr. Sarah Omondi',
        date: '2025-01-15',
        time: '02:30 PM',
        type: 'video',
        status: 'confirmed',
        link: 'https://telehealth.example.com/room/abc123'
      }
    ],
    past: [
      {
        id: 3,
        hospital: 'Nairobi Hospital',
        logo: '🏥',
        department: 'Cardiology',
        doctor: 'Dr. James Kimani',
        date: '2024-10-15',
        time: '09:00 AM',
        type: 'in-person',
        status: 'completed',
        notes: 'Blood pressure normal. Continue current medication.'
      }
    ]
  };

  const departments = [
    'General Medicine',
    'Cardiology',
    'Dermatology',
    'Orthopedics',
    'Pediatrics',
    'Gynecology',
    'Neurology',
    'Psychiatry'
  ];

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const filteredHospitals = hospitals.filter(h => 
    h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    h.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const BookingModal = () => {
    const [step, setStep] = useState(1);
    const [selectedDept, setSelectedDept] = useState(null);
    const [selectedDate, setSelectedDate] = useState(null);
    const [selectedTime, setSelectedTime] = useState(null);

    const timeSlots = ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'];

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Book Appointment</h2>
              <button 
                onClick={() => setShowBookingModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                ✕
              </button>
            </div>
            <div className="flex gap-2 mt-4">
              {[1, 2, 3, 4].map(s => (
                <div 
                  key={s}
                  className={`flex-1 h-2 rounded-full ${s <= step ? 'bg-primary-500' : 'bg-gray-200'}`}
                />
              ))}
            </div>
          </div>

          <div className="p-6">
            {step === 1 && (
              <div className="space-y-4">
                <h3 className="font-semibold text-gray-900">Select Hospital</h3>
                <div className="relative">
                  <Search size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search hospitals..."
                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="space-y-3 max-h-72 overflow-y-auto">
                  {filteredHospitals.map(hospital => (
                    <div key={hospital.id} className="border border-gray-200 rounded-xl overflow-hidden">
                      <button
                        onClick={() => {
                          setSelectedHospital(hospital);
                          setStep(2);
                        }}
                        className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 transition-colors text-left"
                      >
                        <span className="text-2xl">{hospital.logo}</span>
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{hospital.name}</p>
                          <p className="text-sm text-gray-500">{hospital.location}</p>
                        </div>
                        <ChevronRight size={20} className="text-gray-400" />
                      </button>
                      
                      {/* Contact Info */}
                      <div className="px-3 pb-3 pt-1 bg-gray-50 border-t border-gray-100">
                        <div className="flex flex-wrap gap-2 text-xs">
                          <span className="px-2 py-1 bg-white rounded text-gray-600">
                            {hospital.phone}
                          </span>
                          {hospital.hasOnlineBooking && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                window.open(hospital.bookingUrl, '_blank');
                              }}
                              className="px-2 py-1 bg-primary-100 text-primary-700 rounded hover:bg-primary-200 flex items-center gap-1"
                            >
                              <ExternalLink size={12} />
                              Book Online
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <button onClick={() => setStep(1)} className="text-sm text-primary-600">
                    ← Back
                  </button>
                  <span className="text-gray-400">|</span>
                  <span className="text-sm text-gray-500">{selectedHospital?.name}</span>
                </div>
                <h3 className="font-semibold text-gray-900">Select Department</h3>
                <div className="grid grid-cols-2 gap-3">
                  {(selectedHospital?.departments || departments).map(dept => (
                    <button
                      key={dept}
                      onClick={() => {
                        setSelectedDept(dept);
                        setStep(3);
                      }}
                      className={`p-4 border-2 rounded-xl text-center transition-colors ${
                        selectedDept === dept 
                          ? 'border-primary-500 bg-primary-50' 
                          : 'border-gray-200 hover:border-primary-300'
                      }`}
                    >
                      <Stethoscope size={24} className="mx-auto mb-2 text-primary-500" />
                      <p className="text-sm font-medium text-gray-900">{dept}</p>
                    </button>
                  ))}
                </div>
                <button 
                  onClick={() => setStep(1)}
                  className="w-full py-3 text-gray-600 hover:bg-gray-100 rounded-xl"
                >
                  Back
                </button>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <h3 className="font-semibold text-gray-900">Select Date & Time</h3>
                <div className="grid grid-cols-7 gap-2">
                  {Array.from({ length: 14 }, (_, i) => {
                    const date = new Date();
                    date.setDate(date.getDate() + i);
                    const isSelected = selectedDate === date.toISOString().split('T')[0];
                    return (
                      <button
                        key={i}
                        onClick={() => setSelectedDate(date.toISOString().split('T')[0])}
                        className={`p-2 text-center rounded-lg ${
                          isSelected ? 'bg-primary-500 text-white' : 'bg-gray-50 hover:bg-gray-100'
                        }`}
                      >
                        <p className="text-xs">{date.toLocaleDateString('en-GB', { weekday: 'short' })}</p>
                        <p className="font-semibold">{date.getDate()}</p>
                      </button>
                    );
                  })}
                </div>
                
                {selectedDate && (
                  <div className="space-y-2">
                    <p className="font-medium text-gray-900">Available Times</p>
                    <div className="grid grid-cols-3 gap-2">
                      {timeSlots.map(time => (
                        <button
                          key={time}
                          onClick={() => setSelectedTime(time)}
                          className={`py-2 px-3 rounded-lg text-sm ${
                            selectedTime === time
                              ? 'bg-primary-500 text-white'
                              : 'bg-gray-100 hover:bg-gray-200'
                          }`}
                        >
                          {time}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-3">
                  <button 
                    onClick={() => setStep(2)}
                    className="flex-1 py-3 text-gray-600 hover:bg-gray-100 rounded-xl"
                  >
                    Back
                  </button>
                  <button 
                    onClick={() => setStep(4)}
                    disabled={!selectedDate || !selectedTime}
                    className="flex-1 py-3 bg-primary-500 text-white rounded-xl disabled:opacity-50"
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <h3 className="font-semibold text-gray-900">Confirm Booking</h3>
                <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{selectedHospital?.logo}</span>
                    <div>
                      <p className="font-medium text-gray-900">{selectedHospital?.name}</p>
                      <p className="text-sm text-gray-500">{selectedDept}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Calendar size={16} />
                    <span>{selectedDate && formatDate(selectedDate)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Clock size={16} />
                    <span>{selectedTime}</span>
                  </div>
                  
                  {/* Hospital Contact Info */}
                  <div className="border-t border-gray-200 pt-3 mt-3">
                    <p className="text-xs text-gray-500 mb-2">Hospital Contact</p>
                    <div className="flex flex-wrap gap-2">
                      <a 
                        href={`tel:${selectedHospital?.phone}`}
                        className="flex items-center gap-1 px-3 py-1.5 bg-white rounded-lg text-sm text-primary-600 hover:bg-primary-50"
                      >
                        <Phone size={14} />
                        {selectedHospital?.phone}
                      </a>
                      {selectedHospital?.hasOnlineBooking && (
                        <button
                          onClick={() => window.open(selectedHospital?.bookingUrl, '_blank')}
                          className="flex items-center gap-1 px-3 py-1.5 bg-white rounded-lg text-sm text-primary-600 hover:bg-primary-50"
                        >
                          <ExternalLink size={14} />
                          Book Online
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button 
                    onClick={() => setStep(3)}
                    className="flex-1 py-3 text-gray-600 hover:bg-gray-100 rounded-xl"
                  >
                    Back
                  </button>
                  <button 
                    onClick={() => {
                      setShowBookingModal(false);
                      alert('Appointment booked successfully! A confirmation SMS has been sent to your phone.');
                    }}
                    className="flex-1 py-3 bg-primary-500 text-white rounded-xl"
                  >
                    Confirm Booking
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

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
              <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
              <p className="text-gray-500">Manage your medical appointments</p>
            </div>
          </div>
          <button 
            onClick={() => setShowBookingModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-xl hover:bg-primary-600"
          >
            <Plus size={20} />
            Book New
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-6 border-b border-gray-200">
          {['upcoming', 'past'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 text-sm font-medium capitalize border-b-2 transition-colors ${
                activeTab === tab
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab} ({appointments[tab].length})
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-4xl mx-auto space-y-4">
          {appointments[activeTab].map(apt => (
            <div 
              key={apt.id}
              className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-primary-100 to-primary-200 rounded-2xl flex items-center justify-center text-3xl">
                    {apt.logo}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{apt.hospital}</h3>
                    <p className="text-gray-500">{apt.department}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Stethoscope size={14} className="text-primary-500" />
                      <span className="text-sm text-gray-600">{apt.doctor}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${
                    apt.status === 'confirmed' 
                      ? 'bg-emerald-100 text-emerald-700' 
                      : 'bg-gray-100 text-gray-700'
                  }`}>
                    {apt.status === 'confirmed' && <CheckCircle2 size={14} />}
                    {apt.status}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-4">
                <div className="flex items-center gap-2">
                  <Calendar size={16} className="text-primary-500" />
                  <span>{formatDate(apt.date)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-primary-500" />
                  <span>{apt.time}</span>
                </div>
                <div className="flex items-center gap-2">
                  {apt.type === 'video' ? <Video size={16} className="text-primary-500" /> : <Building2 size={16} className="text-primary-500" />}
                  <span className="capitalize">{apt.type} Consultation</span>
                </div>
              </div>

              {apt.address && (
                <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
                  <MapPin size={16} className="text-primary-500" />
                  <span>{apt.address}</span>
                </div>
              )}

              {apt.notes && (
                <div className="p-4 bg-gray-50 rounded-xl text-sm text-gray-700">
                  <p className="font-medium mb-1">Doctor's Notes:</p>
                  <p>{apt.notes}</p>
                </div>
              )}

              <div className="flex gap-3 mt-4">
                {activeTab === 'upcoming' ? (
                  <>
                    {apt.type === 'video' ? (
                      <button className="flex-1 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 flex items-center justify-center gap-2">
                        <Video size={18} />
                        Join Video Call
                      </button>
                    ) : (
                      <button className="flex-1 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 flex items-center justify-center gap-2">
                        <MapPin size={18} />
                        Get Directions
                      </button>
                    )}
                    <button className="flex-1 py-2 border-2 border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50">
                      Reschedule
                    </button>
                    <button className="flex-1 py-2 border-2 border-red-200 text-red-600 rounded-lg hover:bg-red-50">
                      Cancel
                    </button>
                  </>
                ) : (
                  <button className="flex-1 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200">
                    View Summary
                  </button>
                )}
              </div>
            </div>
          ))}

          {appointments[activeTab].length === 0 && (
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar size={40} className="text-gray-400" />
              </div>
              <p className="text-gray-500">No {activeTab} appointments</p>
              <button 
                onClick={() => setShowBookingModal(true)}
                className="mt-4 px-6 py-2 bg-primary-500 text-white rounded-xl"
              >
                Book Appointment
              </button>
            </div>
          )}
        </div>
      </div>

      {showBookingModal && <BookingModal />}
    </div>
  );
};

export default AppointmentsScreen;
