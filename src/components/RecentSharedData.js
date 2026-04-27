import React from 'react';
import { 
  Share2, User, Building2, Shield, Clock, ChevronRight,
  FileText, Activity, Stethoscope
} from 'lucide-react';

/**
 * Recent Shared Data Component
 * Shows data sharing history with healthcare providers
 * Based on reference image design - bottom right section
 */

const RecentSharedData = ({ sharedData }) => {
  // Default data if not provided
  const defaultSharedData = [
    {
      id: 'share-001',
      recipient: {
        type: 'doctor',
        name: 'Dr. James Kimani',
        institution: 'Pendo Medical Centre',
        avatar: null
      },
      sharedItems: [
        { type: 'record', name: 'Full Medical History' },
        { type: 'lab', name: 'Blood Test Results' }
      ],
      sharedAt: '2026-04-27T14:30:00',
      accessLevel: 'full',
      status: 'active'
    },
    {
      id: 'share-002',
      recipient: {
        type: 'hospital',
        name: 'Nairobi Hospital',
        institution: 'Cardiology Dept',
        avatar: null
      },
      sharedItems: [
        { type: 'imaging', name: 'ECG Report' },
        { type: 'record', name: 'Discharge Summary' }
      ],
      sharedAt: '2026-04-20T09:15:00',
      accessLevel: 'limited',
      status: 'active'
    },
    {
      id: 'share-003',
      recipient: {
        type: 'doctor',
        name: 'Dr. Sarah Ochieng',
        institution: 'Aga Khan University Hospital',
        avatar: null
      },
      sharedItems: [
        { type: 'lab', name: 'Liver Function Test' }
      ],
      sharedAt: '2026-04-15T16:45:00',
      accessLevel: 'single-use',
      status: 'expired'
    },
    {
      id: 'share-004',
      recipient: {
        type: 'insurance',
        name: 'Jubilee Insurance',
        institution: 'Claims Dept',
        avatar: null
      },
      sharedItems: [
        { type: 'record', name: 'Treatment Records' },
        { type: 'lab', name: 'Lab Reports' },
        { type: 'imaging', name: 'X-Ray Results' }
      ],
      sharedAt: '2026-04-10T11:20:00',
      accessLevel: 'limited',
      status: 'active'
    }
  ];

  const data = sharedData || defaultSharedData;

  const getTypeIcon = (type) => {
    switch (type) {
      case 'doctor': return <Stethoscope size={16} className="text-teal-600" />;
      case 'hospital': return <Building2 size={16} className="text-blue-600" />;
      case 'insurance': return <Shield size={16} className="text-purple-600" />;
      default: return <User size={16} className="text-gray-600" />;
    }
  };

  const getItemIcon = (type) => {
    switch (type) {
      case 'record': return <FileText size={14} className="text-gray-500" />;
      case 'lab': return <Activity size={14} className="text-teal-500" />;
      case 'imaging': return <Activity size={14} className="text-blue-500" />;
      default: return <FileText size={14} className="text-gray-500" />;
    }
  };

  const getAccessLevelBadge = (level) => {
    const styles = {
      full: 'bg-green-100 text-green-700',
      limited: 'bg-yellow-100 text-yellow-700',
      'single-use': 'bg-orange-100 text-orange-700'
    };
    return styles[level] || 'bg-gray-100 text-gray-700';
  };

  const getStatusBadge = (status) => {
    const styles = {
      active: 'bg-green-100 text-green-700',
      expired: 'bg-gray-100 text-gray-600',
      revoked: 'bg-red-100 text-red-700'
    };
    return styles[status] || 'bg-gray-100 text-gray-700';
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    
    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    return 'Just now';
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Share2 size={20} className="text-teal-600" />
          Recent Shared Data
        </h3>
        <button className="text-sm text-teal-600 font-medium hover:underline">
          View All
        </button>
      </div>

      <div className="space-y-4">
        {data.map((share) => (
          <div 
            key={share.id} 
            className="p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <div className="flex items-start gap-3">
              {/* Recipient Avatar */}
              <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm">
                {getTypeIcon(share.recipient.type)}
              </div>

              {/* Share Details */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900 truncate">
                      {share.recipient.name}
                    </p>
                    <p className="text-sm text-gray-500">
                      {share.recipient.institution}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(share.status)}`}>
                      {share.status}
                    </span>
                  </div>
                </div>

                {/* Shared Items */}
                <div className="mt-2 flex flex-wrap gap-2">
                  {share.sharedItems.map((item, index) => (
                    <div 
                      key={index}
                      className="flex items-center gap-1 px-2 py-1 bg-white rounded-lg text-xs text-gray-600"
                    >
                      {getItemIcon(item.type)}
                      <span>{item.name}</span>
                    </div>
                  ))}
                </div>

                {/* Footer */}
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getAccessLevelBadge(share.accessLevel)}`}>
                      {share.accessLevel.replace('-', ' ')}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-gray-500">
                      <Clock size={12} />
                      {formatTime(share.sharedAt)}
                    </span>
                  </div>
                  <ChevronRight size={16} className="text-gray-400" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Share New Data Button */}
      <button className="w-full mt-4 p-3 bg-teal-50 text-teal-700 rounded-xl font-medium hover:bg-teal-100 transition-colors flex items-center justify-center gap-2">
        <Share2 size={18} />
        Share New Data
      </button>
    </div>
  );
};

export default RecentSharedData;
