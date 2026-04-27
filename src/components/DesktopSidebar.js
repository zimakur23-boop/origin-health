import React from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  Building2, 
  Share2, 
  User, 
  Shield,
  ChevronRight,
  Stethoscope,
  Clock,
  Activity
} from 'lucide-react';
import { patientData } from '../data/store';

const DesktopSidebar = ({ currentScreen, onNavigate, profile, visitTabs, onVisitSelect }) => {
  const menuItems = [
    { id: 'home', icon: LayoutDashboard, label: 'Dashboard', badge: null },
    { id: 'patient-timeline', icon: Activity, label: 'Timeline', badge: 3 },
    { id: 'records', icon: FileText, label: 'Medical Records', badge: patientData.records.length },
    { id: 'hospitals', icon: Building2, label: 'Hospitals', badge: patientData.hospitals.length },
    { id: 'share', icon: Share2, label: 'Share Access', badge: null },
    { id: 'profile', icon: User, label: 'Profile', badge: null },
  ];

  const activeVisit = visitTabs.find(v => v.status === 'active');
  const unreadNotifications = patientData.notifications.filter(n => !n.read).length;

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <aside className="desktop-sidebar">
      {/* Logo & Brand */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center text-white font-bold text-lg">
            O
          </div>
          <div>
            <h1 className="font-bold text-xl text-gray-900">ORIGIN</h1>
            <p className="text-xs text-gray-500">Health Identity</p>
          </div>
        </div>
      </div>

      {/* Health ID Card */}
      <div className="p-4">
        <div className="bg-gradient-to-br from-primary-600 to-primary-800 rounded-2xl p-4 text-white">
          <div className="flex items-center justify-between mb-3">
            <Shield size={20} className="text-primary-200" />
            <span className="text-xs text-primary-200">Health ID</span>
          </div>
          <p className="text-lg font-mono font-semibold tracking-wide mb-1">
            {profile.healthId}
          </p>
          <p className="text-xs text-primary-200">
            {profile.firstName} {profile.lastName}
          </p>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-3 py-4">
        <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Main Menu
        </p>
        <div className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentScreen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive 
                    ? 'bg-primary-50 text-primary-700 shadow-sm' 
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon size={18} className={isActive ? 'text-primary-600' : 'text-gray-400'} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className={`px-2 py-0.5 text-xs rounded-full ${
                    isActive ? 'bg-primary-200 text-primary-800' : 'bg-gray-200 text-gray-700'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Active Visit Section */}
      {activeVisit && (
        <div className="px-3 pb-4">
          <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Active Visit
          </p>
          <button
            onClick={() => onVisitSelect(activeVisit)}
            className="w-full p-4 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-100 rounded-2xl text-left hover:shadow-md transition-all group"
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{activeVisit.hospitalLogo}</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">{activeVisit.hospitalName}</p>
                  <p className="text-xs text-gray-500">{activeVisit.department}</p>
                </div>
              </div>
              <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
            </div>
            
            <div className="flex items-center gap-4 text-xs text-gray-600 mb-3">
              <div className="flex items-center gap-1">
                <Stethoscope size={12} />
                <span>{activeVisit.doctor}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock size={12} />
                <span>{formatTime(activeVisit.openedAt)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="text-center">
                  <p className="text-xs text-gray-500">Total</p>
                  <p className="font-semibold text-gray-900">KES {activeVisit.totalCost.toLocaleString()}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500">Balance</p>
                  <p className="font-semibold text-amber-600">KES {activeVisit.patientBalance.toLocaleString()}</p>
                </div>
              </div>
              <ChevronRight size={16} className="text-gray-400 group-hover:text-gray-600 transition-colors" />
            </div>
          </button>
        </div>
      )}

      {/* User Profile Footer */}
      <div className="p-4 border-t border-gray-100">
        <button 
          onClick={() => onNavigate('profile')}
          className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors"
        >
          <div className="w-10 h-10 bg-gradient-to-br from-primary-100 to-primary-200 rounded-full flex items-center justify-center text-primary-700 font-semibold">
            {profile.firstName[0]}{profile.lastName[0]}
          </div>
          <div className="flex-1 text-left">
            <p className="font-medium text-gray-900 text-sm">{profile.firstName} {profile.lastName}</p>
            <p className="text-xs text-gray-500">View Profile</p>
          </div>
          {unreadNotifications > 0 && (
            <span className="w-5 h-5 bg-red-500 text-white text-xs font-semibold rounded-full flex items-center justify-center">
              {unreadNotifications}
            </span>
          )}
        </button>
      </div>
    </aside>
  );
};

export default DesktopSidebar;
