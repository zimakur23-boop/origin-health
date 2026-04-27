import React from 'react';
import Header from '../components/Header';
import { patientData } from '../data/store';
import { 
  User, 
  ChevronRight, 
  Shield, 
  Bell, 
  Database, 
  HelpCircle, 
  FileText,
  LogOut,
  Heart,
  Droplet,
  Calendar,
  Phone,
  Edit3,
  Eye,
  Users,
  Gift,
  Star
} from 'lucide-react';

const ProfileScreen = ({ isDesktop, onBack, onNavigate }) => {
  const { profile, healthSummary } = patientData;

  // Get current subscription tier
  const currentTier = localStorage.getItem('origin_subscription_tier') || 'free';
  const tierLabels = { free: 'Free', plus: 'Plus', pro: 'Pro' };

  const menuItems = [
    { icon: Star, label: 'Upgrade Plan', sublabel: `Current: Origin ${tierLabels[currentTier]}`, color: 'text-primary-600', bgColor: 'bg-primary-100', action: () => onNavigate && onNavigate('upgrade'), highlight: currentTier === 'free' },
    { icon: Gift, label: 'Invite Friends', sublabel: 'Earn free months', color: 'text-amber-600', bgColor: 'bg-amber-100', action: () => onNavigate && onNavigate('invite') },
    { icon: Shield, label: 'Privacy & Security', color: 'text-green-600', bgColor: 'bg-green-100', action: null },
    { icon: Eye, label: 'Access History', color: 'text-primary-600', bgColor: 'bg-primary-100', action: () => onNavigate && onNavigate('access-logs') },
    { icon: Users, label: 'Origin Family', color: 'text-amber-600', bgColor: 'bg-amber-100', action: () => onNavigate && onNavigate('origin-upgrade') },
    { icon: Bell, label: 'Notifications', color: 'text-blue-600', bgColor: 'bg-blue-100', action: null },
    { icon: Database, label: 'Data Backup', color: 'text-purple-600', bgColor: 'bg-purple-100', action: null },
    { icon: FileText, label: 'Export Records', color: 'text-orange-600', bgColor: 'bg-orange-100', action: null },
    { icon: HelpCircle, label: 'Help & Support', color: 'text-gray-600', bgColor: 'bg-gray-100', action: () => onNavigate && onNavigate('help') },
  ];

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-GB', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric' 
    });
  };

  return (
    <div className="min-h-full bg-gray-50">
      <Header 
        title="Profile & Settings" 
        showBack={!!onBack}
        onBack={onBack}
        isDesktop={isDesktop}
      />
      
      <div className={`${isDesktop ? 'p-8' : 'px-4 pb-4'} space-y-4`}>
        {/* Profile Card */}
        <div className="bg-white rounded-xl p-5">
          <div className="flex items-center gap-4 mb-5">
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center text-3xl relative">
              👤
              <button 
                onClick={() => onNavigate && onNavigate('profile-edit')}
                className="absolute bottom-0 right-0 w-6 h-6 bg-primary-500 text-white rounded-full flex items-center justify-center"
              >
                <Edit3 size={14} />
              </button>
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-gray-900">
                {profile.firstName} {profile.lastName}
              </h2>
              <p className="text-sm text-gray-500">Health ID: {profile.healthId}</p>
            </div>
            <button 
              onClick={() => onNavigate && onNavigate('profile-edit')}
              className="px-4 py-2 bg-primary-50 text-primary-600 rounded-lg font-medium hover:bg-primary-100 flex items-center gap-2"
            >
              <Edit3 size={16} />
              Edit Profile
            </button>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                <Droplet size={20} className="text-red-600" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Blood Type</p>
                <p className="font-semibold text-gray-900">{profile.bloodType}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <Calendar size={20} className="text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Date of Birth</p>
                <p className="font-semibold text-gray-900">{formatDate(profile.dateOfBirth)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Health Overview */}
        <div className="bg-white rounded-xl p-5">
          <h3 className="text-base font-semibold text-gray-900 mb-4">Health Overview</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 border border-gray-100 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <Heart size={16} className="text-red-500" />
                <span className="text-xs text-gray-500">Conditions</span>
              </div>
              <p className="font-semibold text-gray-900">{healthSummary.conditions.length} Active</p>
            </div>
            <div className="p-3 border border-gray-100 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <Droplet size={16} className="text-orange-500" />
                <span className="text-xs text-gray-500">Allergies</span>
              </div>
              <p className="font-semibold text-gray-900">{healthSummary.allergies.length} Known</p>
            </div>
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="bg-white rounded-xl p-5">
          <h3 className="text-base font-semibold text-gray-900 mb-4">Emergency Contact</h3>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                <User size={20} className="text-purple-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{profile.emergencyContact.name}</p>
                <p className="text-xs text-gray-500">{profile.emergencyContact.relationship}</p>
              </div>
            </div>
            <a 
              href={`tel:${profile.emergencyContact.phone}`}
              className="p-2 bg-primary/10 rounded-full text-primary hover:bg-primary/20 transition-colors"
            >
              <Phone size={18} />
            </a>
          </div>
        </div>

        {/* Menu Items */}
        <div className="bg-white rounded-xl overflow-hidden">
          {menuItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <button 
                key={item.label}
                onClick={item.action || undefined}
                className={`w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors ${
                  index !== menuItems.length - 1 ? 'border-b border-gray-100' : ''
                } ${item.highlight ? 'bg-primary-50' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 ${item.bgColor} rounded-full flex items-center justify-center`}>
                    <Icon size={20} className={item.color} />
                  </div>
                  <div className="text-left">
                    <span className="font-medium text-gray-900">{item.label}</span>
                    {item.sublabel && (
                      <p className="text-xs text-gray-500">{item.sublabel}</p>
                    )}
                  </div>
                </div>
                <ChevronRight size={20} className="text-gray-400" />
              </button>
            );
          })}
        </div>

        {/* Logout */}
        <button className="w-full flex items-center justify-center gap-2 p-4 bg-red-50 rounded-xl text-red-600 font-medium hover:bg-red-100 transition-colors">
          <LogOut size={20} />
          Log Out
        </button>

        {/* App Info */}
        <p className="text-center text-xs text-gray-400">
          AfyaVault v1.0.0 • Your Health. Your Data. Your Control.
        </p>

        <div className="h-4"></div>
      </div>
    </div>
  );
};

export default ProfileScreen;
