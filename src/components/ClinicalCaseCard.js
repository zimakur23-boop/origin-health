/**
 * Clinical Case Card
 * Patient view of their illness episodes
 */

import React from 'react';
import { 
  Activity, Clock, ChevronRight, Shield, AlertCircle,
  CheckCircle2, FileText
} from 'lucide-react';

const STATUS_CONFIG = {
  active: { color: 'bg-amber-100 text-amber-700', label: 'Active' },
  resolved: { color: 'bg-emerald-100 text-emerald-700', label: 'Resolved' },
  chronic: { color: 'bg-blue-100 text-blue-700', label: 'Chronic' },
  referred: { color: 'bg-purple-100 text-purple-700', label: 'Referred' }
};

const TYPE_CONFIG = {
  general: { icon: Activity, label: 'General' },
  chronic: { icon: Clock, label: 'Chronic Condition' },
  emergency: { icon: AlertCircle, label: 'Emergency' },
  follow_up: { icon: CheckCircle2, label: 'Follow-up' }
};

const ClinicalCaseCard = ({ caseData, onClick }) => {
  const status = STATUS_CONFIG[caseData.status] || STATUS_CONFIG.active;
  const type = TYPE_CONFIG[caseData.case_type] || TYPE_CONFIG.general;
  const TypeIcon = type.icon;

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Unknown date';
    return new Date(timestamp).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatRelativeTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return `${Math.floor(diffDays / 30)} months ago`;
  };

  return (
    <div 
      onClick={onClick}
      className="bg-white rounded-2xl p-5 shadow-soft border border-gray-100 hover:shadow-medium transition-all cursor-pointer group"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-primary-100 to-primary-200 rounded-xl flex items-center justify-center text-primary-700">
            <TypeIcon size={24} />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 group-hover:text-primary-700 transition-colors">
              {caseData.title}
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">{type.label}</p>
          </div>
        </div>
        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${status.color}`}>
          {status.label}
        </span>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-4 mb-4">
        <div className="flex items-center gap-1.5 text-sm text-gray-600">
          <FileText size={16} className="text-gray-400" />
          <span>{caseData.event_count || 0} events</span>
        </div>
        <div className="flex items-center gap-1.5 text-sm text-gray-600">
          <Shield size={16} className="text-emerald-500" />
          <span>{caseData.verified_count || 0} verified</span>
        </div>
        {caseData.last_activity && (
          <div className="flex items-center gap-1.5 text-sm text-gray-500">
            <Clock size={16} />
            <span>{formatRelativeTime(caseData.last_activity)}</span>
          </div>
        )}
      </div>

      {/* Timeline preview */}
      <div className="flex items-center gap-2 text-xs text-gray-500 mb-4">
        <span>Started {formatDate(caseData.start_date)}</span>
        {caseData.end_date && (
          <>
            <span className="text-gray-300">→</span>
            <span>Resolved {formatDate(caseData.end_date)}</span>
          </>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
        <div className="flex -space-x-2">
          {/* Placeholder for doctor avatars */}
          {caseData.primary_doctor_id && (
            <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center text-primary-700 text-xs font-medium border-2 border-white">
              DR
            </div>
          )}
        </div>
        <div className="flex items-center gap-1 text-primary-600 text-sm font-medium group-hover:gap-2 transition-all">
          <span>View Timeline</span>
          <ChevronRight size={18} />
        </div>
      </div>
    </div>
  );
};

export default ClinicalCaseCard;
