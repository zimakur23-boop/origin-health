import React from 'react';
import Header from '../components/Header';
import PatientOverview from '../components/PatientOverview';
import { patientData } from '../data/store';
import { 
  ChevronRight, 
  Heart, 
  AlertTriangle, 
  Pill, 
  Stethoscope,
  Activity,
  Clock,
  Shield,
  CreditCard,
  FileText,
  Building2,
  ArrowRight,
  Calendar,
  Search,
  Activity as ClinicalIcon,
  CheckCircle2,
  TrendingUp,
  Baby
} from 'lucide-react';

const HomeScreen = ({ onEmergencyClick, onVisitSelect, onNavigate, onHealthCategorySelect, isDesktop }) => {
  const { profile, healthSummary, records, visitTabs, hospitals } = patientData;
  
  const recentRecords = records.slice(0, 3);
  const activeVisit = visitTabs.find(v => v.status === 'active');

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Health Summary Cards
  const HealthSummaryCard = ({ icon: Icon, count, label, color, subtext, onClick }) => (
    <div 
      onClick={onClick}
      className="bg-white rounded-2xl p-5 shadow-soft border border-gray-100 hover:shadow-medium transition-all cursor-pointer group"
    >
      <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
        <Icon size={24} />
      </div>
      <p className="text-3xl font-bold text-gray-900 mb-1">{count}</p>
      <p className="text-sm font-medium text-gray-600">{label}</p>
      {subtext && <p className="text-xs text-gray-400 mt-1">{subtext}</p>}
    </div>
  );

  // Record Item Component
  const RecordItem = ({ record }) => {
    const iconConfig = {
      flask: { icon: Activity, color: 'bg-blue-100 text-blue-600' },
      pill: { icon: Pill, color: 'bg-amber-100 text-amber-600' },
      stethoscope: { icon: Stethoscope, color: 'bg-emerald-100 text-emerald-600' },
      scan: { icon: FileText, color: 'bg-purple-100 text-purple-600' },
    };
    const { icon: Icon, color } = iconConfig[record.icon] || iconConfig.flask;
    
    return (
      <div className="flex items-center gap-4 p-4 bg-white rounded-xl shadow-soft border border-gray-100 hover:shadow-medium transition-all cursor-pointer">
        <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center flex-shrink-0`}>
          <Icon size={22} />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-gray-900 text-sm truncate">{record.title}</h4>
          <p className="text-xs text-gray-500 mt-0.5">{record.provider}</p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-xs text-gray-400">{formatDate(record.date)}</p>
          <ChevronRight size={16} className="text-gray-300 ml-auto mt-1" />
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-full bg-gray-50">
      {/* Mobile Header */}
      {!isDesktop && (
        <Header 
          title="ORIGIN" 
          showMenu={true} 
          showBell={true}
          notificationCount={patientData.notifications.filter(n => !n.read).length}
        />
      )}
      
      <div className={`${isDesktop ? 'p-0' : 'px-4 pb-4'} space-y-6`}>
        {/* Welcome Section */}
        <div className={`${isDesktop ? 'bg-gradient-to-r from-primary-600 to-primary-800 p-8' : 'bg-gradient-to-br from-primary-600 to-primary-800 rounded-2xl p-5'} text-white`}>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Shield size={16} className="text-primary-200" />
                <span className="text-xs text-primary-200 font-medium tracking-wide uppercase">
                  Universal Health Platform
                </span>
              </div>
              <h1 className={`font-bold mb-2 ${isDesktop ? 'text-3xl' : 'text-2xl'}`}>
                Hello, {profile.firstName} 👋
              </h1>
              <p className="text-primary-100 text-sm mb-4">
                Your Health, Connected. One record works at every hospital.
              </p>
              <p className="text-xs text-primary-200 mb-4">
                Free. Forever. For Everyone.
              </p>
              
              <div className="flex flex-wrap gap-3">
                <button 
                  onClick={onEmergencyClick}
                  className="flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-xl text-sm font-medium hover:bg-white/30 transition-colors"
                >
                  <Heart size={16} />
                  Emergency Access
                </button>
                <button className="flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-xl text-sm font-medium hover:bg-white/30 transition-colors">
                  <FileText size={16} />
                  View ID Card
                </button>
              </div>
            </div>
            
            <div className={`${isDesktop ? 'w-24 h-24' : 'w-16 h-16'} bg-white/20 rounded-full flex items-center justify-center text-3xl`}>
              👤
            </div>
          </div>
          
          {/* Health ID Badge */}
          <div className="mt-4 p-3 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-primary-200 mb-0.5">Health ID</p>
                <p className="font-mono font-semibold tracking-wider">{profile.healthId}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-primary-200 mb-0.5">Blood Type</p>
                <p className="font-semibold">{profile.bloodType}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Patient Overview - Comprehensive Health Summary */}
        <div className={`${isDesktop ? 'px-8' : 'px-4'} py-6`}>
          <PatientOverview onNavigate={onNavigate} />
        </div>

        {/* Active Visit Tab - Featured */}
        {activeVisit && (
          <div className={`${isDesktop ? 'px-8' : ''}`}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-gray-900">Active Visit</h2>
              <button 
                onClick={() => onVisitSelect(activeVisit)}
                className="text-sm text-primary-600 font-medium flex items-center gap-1 hover:gap-2 transition-all"
              >
                View Full Tab <ArrowRight size={16} />
              </button>
            </div>
            
            <div 
              onClick={() => onVisitSelect(activeVisit)}
              className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl p-5 border-2 border-amber-200 shadow-medium cursor-pointer hover:shadow-strong transition-all"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{activeVisit.hospitalLogo}</span>
                  <div>
                    <h3 className="font-bold text-gray-900">{activeVisit.hospitalName}</h3>
                    <p className="text-sm text-gray-600">{activeVisit.department}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-amber-500 rounded-full animate-pulse" />
                  <span className="text-xs font-medium text-amber-700">Active</span>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="text-center p-3 bg-white/60 rounded-xl">
                  <Clock size={16} className="mx-auto mb-1 text-amber-600" />
                  <p className="text-xs text-gray-500">Started</p>
                  <p className="font-semibold text-gray-900">{formatTime(activeVisit.openedAt)}</p>
                </div>
                <div className="text-center p-3 bg-white/60 rounded-xl">
                  <Stethoscope size={16} className="mx-auto mb-1 text-amber-600" />
                  <p className="text-xs text-gray-500">Doctor</p>
                  <p className="font-semibold text-gray-900 text-sm truncate">{activeVisit.doctor}</p>
                </div>
                <div className="text-center p-3 bg-white/60 rounded-xl">
                  <CreditCard size={16} className="mx-auto mb-1 text-amber-600" />
                  <p className="text-xs text-gray-500">Balance</p>
                  <p className="font-semibold text-amber-700">KES {activeVisit.patientBalance.toLocaleString()}</p>
                </div>
              </div>
              
              {/* Timeline Progress */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Visit Progress</span>
                  <span className="font-medium text-gray-900">
                    {activeVisit.timeline.filter(t => t.status === 'completed').length} of {activeVisit.timeline.length} steps
                  </span>
                </div>
                <div className="h-2 bg-white rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all"
                    style={{ 
                      width: `${(activeVisit.timeline.filter(t => t.status === 'completed').length / activeVisit.timeline.length) * 100}%` 
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Health Summary Grid */}
        <div className={`${isDesktop ? 'px-8' : ''}`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Health Summary</h2>
            <button 
              onClick={() => onNavigate('records')}
              className="text-sm text-primary-600 font-medium flex items-center gap-1"
            >
              View All <ChevronRight size={16} />
            </button>
          </div>
          
          <div className={`grid gap-4 ${isDesktop ? 'grid-cols-4' : 'grid-cols-2'}`}>
            <HealthSummaryCard 
              icon={Heart}
              count={healthSummary.conditions.length}
              label="Conditions"
              color="bg-red-100 text-red-600"
              subtext="2 managed"
              onClick={() => onHealthCategorySelect && onHealthCategorySelect('conditions')}
            />
            <HealthSummaryCard 
              icon={AlertTriangle}
              count={healthSummary.allergies.length}
              label="Allergies"
              color="bg-amber-100 text-amber-600"
              subtext="1 severe"
              onClick={() => onHealthCategorySelect && onHealthCategorySelect('allergies')}
            />
            <HealthSummaryCard 
              icon={Pill}
              count={healthSummary.medications.filter(m => m.status === 'active').length}
              label="Active Meds"
              color="bg-blue-100 text-blue-600"
              subtext="Daily regime"
              onClick={() => onHealthCategorySelect && onHealthCategorySelect('medications')}
            />
            <HealthSummaryCard 
              icon={Stethoscope}
              count={visitTabs.length}
              label="Hospital Visits"
              color="bg-emerald-100 text-emerald-600"
              subtext={`${hospitals.length} hospitals`}
              onClick={() => onNavigate('records')}
            />
          </div>
        </div>

        {/* Clinical Cases Preview - NEW */}
        <div className={`${isDesktop ? 'px-8' : ''}`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Active Case</h2>
            <button 
              onClick={() => onNavigate('patient-timeline')}
              className="text-sm text-primary-600 font-medium flex items-center gap-1 hover:gap-2 transition-all"
            >
              View Full Timeline <ArrowRight size={16} />
            </button>
          </div>
          
          <div 
            onClick={() => onNavigate('patient-timeline')}
            className="bg-white rounded-2xl p-5 border border-gray-200 shadow-soft cursor-pointer hover:shadow-medium transition-all"
          >
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <ClinicalIcon size={28} className="text-emerald-600" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-gray-900">Febrile Illness (Apr 2026)</h3>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">Active</span>
                </div>
                <p className="text-sm text-gray-600 mb-3">
                  Suspected typhoid → Ruled out → Viral infection confirmed
                </p>
                <div className="flex items-center gap-4 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <FileText size={14} />
                    5 events
                  </span>
                  <span className="flex items-center gap-1">
                    <CheckCircle2 size={14} className="text-emerald-500" />
                    4 verified
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock size={14} />
                    Started 3 Apr 2026
                  </span>
                </div>
              </div>
              <ChevronRight size={20} className="text-gray-400" />
            </div>
          </div>
        </div>

        {/* Connected Hospitals Preview */}
        <div className={`${isDesktop ? 'px-8' : ''}`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Connected Hospitals</h2>
            <button 
              onClick={() => onNavigate('hospitals')}
              className="text-sm text-primary-600 font-medium flex items-center gap-1"
            >
              See All <ChevronRight size={16} />
            </button>
          </div>
          
          <div className={`grid gap-3 ${isDesktop ? 'grid-cols-3' : 'grid-cols-1'}`}>
            {hospitals.slice(0, isDesktop ? 3 : 2).map((hospital) => (
              <div 
                key={hospital.id}
                onClick={() => onNavigate('hospitals')}
                className="bg-white rounded-xl p-4 shadow-soft border border-gray-100 hover:shadow-medium transition-all cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{hospital.logo}</span>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-900 truncate">{hospital.name}</h4>
                    <p className="text-xs text-gray-500">{hospital.type}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                      <span>{hospital.visitsCount} visits</span>
                      <span>•</span>
                      <span>Last: {formatDate(hospital.lastVisit)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Records */}
        <div className={`${isDesktop ? 'px-8' : ''}`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Recent Records</h2>
            <button 
              onClick={() => onNavigate('records')}
              className="text-sm text-primary-600 font-medium flex items-center gap-1"
            >
              View All <ChevronRight size={16} />
            </button>
          </div>
          
          <div className={`grid gap-3 ${isDesktop ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {recentRecords.map(record => (
              <RecordItem key={record.id} record={record} />
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className={`${isDesktop ? 'px-8 pb-8' : 'px-4 pb-4'}`}>
          <h2 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className={`grid gap-3 ${isDesktop ? 'grid-cols-4' : 'grid-cols-2'}`}>
            <button 
              onClick={() => onNavigate('hospitals')}
              className="p-4 bg-white rounded-xl shadow-soft border border-gray-100 hover:shadow-medium transition-all text-center"
            >
              <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <Building2 size={24} className="text-primary-600" />
              </div>
              <p className="text-sm font-medium text-gray-900">Find Hospital</p>
            </button>
            <button 
              onClick={() => onNavigate('appointments')}
              className="p-4 bg-white rounded-xl shadow-soft border border-gray-100 hover:shadow-medium transition-all text-center"
            >
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <Calendar size={24} className="text-blue-600" />
              </div>
              <p className="text-sm font-medium text-gray-900">Book Appointment</p>
            </button>
            <button 
              onClick={() => onNavigate('payments')}
              className="p-4 bg-white rounded-xl shadow-soft border border-gray-100 hover:shadow-medium transition-all text-center"
            >
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <CreditCard size={24} className="text-amber-600" />
              </div>
              <p className="text-sm font-medium text-gray-900">Pay Bills</p>
            </button>
            <button 
              onClick={() => onNavigate('medications')}
              className="p-4 bg-white rounded-xl shadow-soft border border-gray-100 hover:shadow-medium transition-all text-center"
            >
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <Pill size={24} className="text-purple-600" />
              </div>
              <p className="text-sm font-medium text-gray-900">My Meds</p>
            </button>
            <button 
              onClick={() => onNavigate('search')}
              className="p-4 bg-white rounded-xl shadow-soft border border-gray-100 hover:shadow-medium transition-all text-center"
            >
              <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <Search size={24} className="text-emerald-600" />
              </div>
              <p className="text-sm font-medium text-gray-900">Search</p>
            </button>
            <button 
              onClick={() => onNavigate('revenue-dashboard')}
              className="p-4 bg-white rounded-xl shadow-soft border border-gray-100 hover:shadow-medium transition-all text-center"
            >
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <TrendingUp size={24} className="text-green-600" />
              </div>
              <p className="text-sm font-medium text-gray-900">Revenue</p>
            </button>
            <button 
              onClick={() => onNavigate('maternal-health')}
              className="p-4 bg-white rounded-xl shadow-soft border border-gray-100 hover:shadow-medium transition-all text-center"
            >
              <div className="w-12 h-12 bg-pink-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <Baby size={24} className="text-pink-600" />
              </div>
              <p className="text-sm font-medium text-gray-900">Maternal</p>
            </button>
            <button 
              onClick={onEmergencyClick}
              className="p-4 bg-white rounded-xl shadow-soft border border-gray-100 hover:shadow-medium transition-all text-center"
            >
              <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <AlertTriangle size={24} className="text-red-600" />
              </div>
              <p className="text-sm font-medium text-gray-900">Emergency</p>
            </button>
          </div>
        </div>

        {/* Bottom padding */}
        <div className="h-4" />
      </div>
    </div>
  );
};

export default HomeScreen;
