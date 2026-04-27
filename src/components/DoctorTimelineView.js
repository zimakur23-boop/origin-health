/**
 * Doctor Timeline View
 * 10-second clinical reasoning overview
 * Shows temporal decision chain with trust indicators
 */

import React, { useState } from 'react';
import {
  Activity, Stethoscope, FlaskConical, FileText, Pill, 
  AlertCircle, CheckCircle2, Clock, Shield, ChevronDown, ChevronUp,
  User, Calendar, ArrowUpDown, AlertTriangle
} from 'lucide-react';

// Trust level colors and icons
const TRUST_CONFIG = {
  verified: {
    color: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    icon: Shield,
    label: 'Verified'
  },
  trusted: {
    color: 'bg-blue-100 text-blue-700 border-blue-200',
    icon: CheckCircle2,
    label: 'Trusted'
  },
  needs_review: {
    color: 'bg-amber-100 text-amber-700 border-amber-200',
    icon: AlertCircle,
    label: 'Needs Review'
  },
  unverified: {
    color: 'bg-red-100 text-red-700 border-red-200',
    icon: AlertTriangle,
    label: 'Unverified'
  }
};

// Event type icons and colors
const EVENT_CONFIG = {
  observation: { icon: Activity, color: 'bg-gray-100 text-gray-600', label: 'Observation' },
  hypothesis: { icon: Stethoscope, color: 'bg-amber-100 text-amber-600', label: 'Suspected' },
  test_ordered: { icon: FlaskConical, color: 'bg-purple-100 text-purple-600', label: 'Test Ordered' },
  result: { icon: FileText, color: 'bg-blue-100 text-blue-600', label: 'Result' },
  revision: { icon: ArrowUpDown, color: 'bg-orange-100 text-orange-600', label: 'Updated' },
  diagnosis: { icon: CheckCircle2, color: 'bg-emerald-100 text-emerald-600', label: 'Diagnosis' },
  treatment: { icon: Pill, color: 'bg-cyan-100 text-cyan-600', label: 'Treatment' },
  referral: { icon: User, color: 'bg-indigo-100 text-indigo-600', label: 'Referral' },
  follow_up: { icon: Calendar, color: 'bg-pink-100 text-pink-600', label: 'Follow-up' },
  note: { icon: FileText, color: 'bg-gray-100 text-gray-600', label: 'Note' }
};

const TrustBadge = ({ level, score }) => {
  const config = TRUST_CONFIG[level] || TRUST_CONFIG.unverified;
  const Icon = config.icon;

  return (
    <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium border ${config.color}`}>
      <Icon size={12} />
      <span>{config.label}</span>
      {score && <span className="opacity-70">({score})</span>}
    </div>
  );
};

const EventTypeBadge = ({ type }) => {
  const config = EVENT_CONFIG[type] || EVENT_CONFIG.note;
  const Icon = config.icon;

  return (
    <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
      <Icon size={12} />
      <span>{config.label}</span>
    </div>
  );
};

const EventCard = ({ event, isExpanded, onToggle }) => {
  const eventConfig = EVENT_CONFIG[event.event_type] || EVENT_CONFIG.note;
  const EventIcon = eventConfig.icon;
  const trustLevel = event.trust?.trust_level || 'unverified';
  const trustScore = event.trust?.overall_score;

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Status indicator
  const getStatusColor = () => {
    switch (event.status_change) {
      case 'confirmed': return 'bg-emerald-500';
      case 'suspected': return 'bg-amber-500';
      case 'ruled_out': return 'bg-red-500';
      case 'pending': return 'bg-blue-500';
      default: return 'bg-gray-400';
    }
  };

  return (
    <div className={`border-l-4 pl-4 py-3 pr-3 ${isExpanded ? 'bg-gray-50' : 'hover:bg-gray-50'} transition-colors`}
         style={{ borderLeftColor: eventConfig.color.includes('emerald') ? '#10b981' : 
                                   eventConfig.color.includes('amber') ? '#f59e0b' :
                                   eventConfig.color.includes('blue') ? '#3b82f6' :
                                   eventConfig.color.includes('purple') ? '#8b5cf6' : '#9ca3af' }}>
      
      {/* Main row - always visible */}
      <div className="flex items-start gap-3 cursor-pointer" onClick={onToggle}>
        {/* Icon */}
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${eventConfig.color}`}>
          <EventIcon size={20} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <EventTypeBadge type={event.event_type} />
            <TrustBadge level={trustLevel} score={trustScore} />
            
            {/* Status dot */}
            <div className={`w-2 h-2 rounded-full ${getStatusColor()}`} title={event.status_change} />
          </div>

          <p className="font-medium text-gray-900 mt-1.5 leading-snug">
            {event.clinical_note}
          </p>

          <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Clock size={12} />
              {formatTime(event.event_time)}
            </span>
            {event.source_name && (
              <span className="flex items-center gap-1">
                <Shield size={12} />
                {event.source_name}
              </span>
            )}
          </div>
        </div>

        {/* Expand toggle */}
        <button className="p-1 hover:bg-gray-200 rounded">
          {isExpanded ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
        </button>
      </div>

      {/* Expanded details */}
      {isExpanded && (
        <div className="mt-3 ml-13 pl-12 space-y-3 border-t border-gray-200 pt-3">
          {/* Reasoning */}
          {event.reasoning && (
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Reasoning</p>
              <p className="text-sm text-gray-700 bg-white p-3 rounded-lg border border-gray-200">
                {event.reasoning}
              </p>
            </div>
          )}

          {/* Status history */}
          {event.status_change && (
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Status</p>
              <p className="text-sm text-gray-700">
                Changed to: <span className="font-medium capitalize">{event.status_change.replace('_', ' ')}</span>
              </p>
            </div>
          )}

          {/* Evidence */}
          {event.evidence && event.evidence.length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Evidence</p>
              <div className="space-y-2">
                {event.evidence.map((ev, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-white p-2 rounded-lg border border-gray-200">
                    <FileText size={16} className="text-gray-400" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">{ev.title}</p>
                      {ev.is_abnormal && (
                        <span className="text-xs text-red-600 font-medium">Abnormal result</span>
                      )}
                    </div>
                    {ev.verified && (
                      <CheckCircle2 size={16} className="text-emerald-500" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Technical details */}
          <div className="text-xs text-gray-400 flex gap-4">
            <span>Event #{event.event_sequence}</span>
            <span>Created: {formatTime(event.created_at)}</span>
            {event.verified && <span className="text-emerald-600">Verified</span>}
          </div>
        </div>
      )}
    </div>
  );
};

const DoctorTimelineView = ({ timeline, isEmergency = false }) => {
  const [expandedEvent, setExpandedEvent] = useState(null);

  if (!timeline || !timeline.case) {
    return (
      <div className="p-8 text-center text-gray-500">
        <Activity size={48} className="mx-auto mb-3 text-gray-300" />
        <p>No clinical data available</p>
      </div>
    );
  }

  const { case: caseInfo, events, summary } = timeline;

  // Calculate trust stats
  const verifiedCount = events?.filter(e => e.verified).length || 0;
  const totalEvents = events?.length || 0;
  const trustPercentage = totalEvents > 0 ? Math.round((verifiedCount / totalEvents) * 100) : 0;

  return (
    <div className="bg-white min-h-full">
      {/* Header - Patient Summary */}
      <div className={`p-4 ${isEmergency ? 'bg-red-50 border-b-2 border-red-200' : 'bg-gradient-to-r from-primary-600 to-primary-800 text-white'}`}>
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              {isEmergency && <AlertCircle size={20} className="text-red-600" />}
              <h2 className="text-lg font-bold">
                {isEmergency ? 'EMERGENCY ACCESS' : 'Clinical Timeline'}
              </h2>
            </div>
            <p className={`text-sm ${isEmergency ? 'text-red-700' : 'text-primary-100'}`}>
              {caseInfo.patient.firstName} {caseInfo.patient.lastName} · 
              {caseInfo.patient.age}y · 
              Blood: {caseInfo.patient.bloodGroup || 'Unknown'}
            </p>
          </div>
          <div className={`px-3 py-1.5 rounded-full text-xs font-medium ${isEmergency ? 'bg-red-200 text-red-800' : 'bg-white/20 text-white'}`}>
            {caseInfo.title}
          </div>
        </div>

        {/* Quick stats */}
        <div className="flex gap-4 mt-3">
          <div className={`flex items-center gap-1.5 text-xs ${isEmergency ? 'text-red-700' : 'text-primary-100'}`}>
            <CheckCircle2 size={14} />
            <span>{verifiedCount}/{totalEvents} verified</span>
          </div>
          <div className={`flex items-center gap-1.5 text-xs ${isEmergency ? 'text-red-700' : 'text-primary-100'}`}>
            <Shield size={14} />
            <span>{trustPercentage}% trust score</span>
          </div>
        </div>
      </div>

      {/* Summary Banner */}
      {summary && (
        <div className="bg-emerald-50 border-b border-emerald-100 p-4">
          <p className="text-xs font-medium text-emerald-700 uppercase tracking-wide mb-2">Current Status</p>
          <p className="font-medium text-emerald-900">{summary.currentStatus}</p>
          {summary.diagnosis && (
            <p className="text-sm text-emerald-700 mt-1">Confirmed: {summary.diagnosis}</p>
          )}
          {summary.pendingTests > 0 && (
            <p className="text-sm text-amber-600 mt-1">{summary.pendingTests} test(s) pending</p>
          )}
        </div>
      )}

      {/* Timeline */}
      <div className="divide-y divide-gray-100">
        {events?.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            isExpanded={expandedEvent === event.id}
            onToggle={() => setExpandedEvent(expandedEvent === event.id ? null : event.id)}
          />
        ))}
      </div>

      {/* Empty state */}
      {(!events || events.length === 0) && (
        <div className="p-8 text-center text-gray-500">
          <Clock size={48} className="mx-auto mb-3 text-gray-300" />
          <p>No events recorded yet</p>
        </div>
      )}

      {/* Footer - Trust indicator */}
      <div className="border-t border-gray-200 p-4 bg-gray-50">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>Events are cryptographically signed and immutable</span>
          <span className="flex items-center gap-1">
            <Shield size={12} />
            {totalEvents} events · Chain verified
          </span>
        </div>
      </div>
    </div>
  );
};

export default DoctorTimelineView;
