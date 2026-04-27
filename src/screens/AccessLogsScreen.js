import React, { useState } from 'react';
import { 
  ChevronLeft, 
  Eye,
  Clock,
  User,
  Building2,
  Shield,
  CheckCircle2,
  X,
  Calendar,
  Download,
  AlertTriangle,
  Search
} from 'lucide-react';

const AccessLogsScreen = ({ isDesktop, onBack, accessLogs = [] }) => {
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);

  // Mock access logs if none provided
  const mockLogs = [
    {
      id: 1,
      accessorName: 'Dr. James Kimani',
      accessorType: 'doctor',
      hospital: 'Nairobi Hospital',
      accessedAt: '2024-05-20T10:30:00',
      accessType: 'view',
      expiryType: '24h',
      itemsAccessed: ['conditions', 'allergies', 'medications', 'recent_visits'],
      ipAddress: '192.168.1.45',
      device: 'Chrome on Windows'
    },
    {
      id: 2,
      accessorName: 'Dr. Sarah Omondi',
      accessorType: 'doctor',
      hospital: 'Nairobi Hospital',
      accessedAt: '2024-05-15T14:20:00',
      accessType: 'view',
      expiryType: '24h',
      itemsAccessed: ['lab_results', 'prescriptions'],
      ipAddress: '192.168.1.46',
      device: 'Safari on iPad'
    },
    {
      id: 3,
      accessorName: 'Emergency Department',
      accessorType: 'hospital',
      hospital: 'Kenyatta National Hospital',
      accessedAt: '2024-04-28T02:15:00',
      accessType: 'emergency',
      expiryType: '1h',
      itemsAccessed: ['emergency_card', 'conditions', 'allergies', 'medications'],
      ipAddress: '10.20.30.40',
      device: 'Emergency Terminal'
    },
    {
      id: 4,
      accessorName: 'Aga Khan Reception',
      accessorType: 'staff',
      hospital: 'Aga Khan University Hospital',
      accessedAt: '2024-04-22T09:00:00',
      accessType: 'view',
      expiryType: '7d',
      itemsAccessed: ['insurance_info', 'contact_details'],
      ipAddress: '192.168.2.10',
      device: 'Chrome on Desktop'
    }
  ];

  const logs = accessLogs.length > 0 ? accessLogs : mockLogs;

  const filteredLogs = logs.filter(log => {
    const matchesFilter = filter === 'all' || 
      (filter === 'doctors' && log.accessorType === 'doctor') ||
      (filter === 'emergency' && log.accessType === 'emergency') ||
      (filter === 'expired' && new Date(log.accessedAt) < new Date(Date.now() - 24 * 60 * 60 * 1000));
    
    const matchesSearch = searchQuery === '' ||
      log.accessorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.hospital.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesFilter && matchesSearch;
  });

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatTime = (dateStr) => {
    return new Date(dateStr).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getAccessTypeColor = (type) => {
    switch (type) {
      case 'emergency':
        return 'bg-red-100 text-red-700';
      case 'view':
        return 'bg-blue-100 text-blue-700';
      case 'download':
        return 'bg-amber-100 text-amber-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getAccessTypeLabel = (type) => {
    switch (type) {
      case 'emergency':
        return 'Emergency Access';
      case 'view':
        return 'View Only';
      case 'download':
        return 'Downloaded';
      default:
        return type;
    }
  };

  const itemLabels = {
    conditions: 'Medical Conditions',
    allergies: 'Allergies',
    medications: 'Current Medications',
    recent_visits: 'Recent Hospital Visits',
    lab_results: 'Lab Test Results',
    prescriptions: 'Prescriptions',
    emergency_card: 'Emergency Card',
    insurance_info: 'Insurance Information',
    contact_details: 'Contact Details'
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
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
                <Eye size={24} className="text-primary-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Access Logs</h1>
                <p className="text-gray-500">Track who viewed your health data</p>
              </div>
            </div>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 text-primary-600 hover:bg-primary-50 rounded-lg font-medium">
            <Download size={18} />
            Export
          </button>
        </div>

        {/* Search and Filter */}
        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by doctor or hospital..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div className="flex gap-2">
            {['all', 'doctors', 'emergency', 'expired'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                  filter === f
                    ? 'bg-primary-500 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-4xl mx-auto space-y-4">
          {filteredLogs.length > 0 ? (
            filteredLogs.map(log => (
              <div 
                key={log.id}
                onClick={() => setSelectedLog(log)}
                className="bg-white rounded-xl p-5 shadow-soft border border-gray-100 hover:shadow-medium transition-all cursor-pointer"
              >
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    log.accessType === 'emergency' ? 'bg-red-100' : 'bg-primary-100'
                  }`}>
                    {log.accessType === 'emergency' ? (
                      <AlertTriangle size={24} className="text-red-600" />
                    ) : (
                      <User size={24} className="text-primary-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-gray-900">{log.accessorName}</h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getAccessTypeColor(log.accessType)}`}>
                        {getAccessTypeLabel(log.accessType)}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
                      <span className="flex items-center gap-1">
                        <Building2 size={14} />
                        {log.hospital}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar size={14} />
                        {formatDate(log.accessedAt)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={14} />
                        {formatTime(log.accessedAt)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {log.itemsAccessed.map((item, idx) => (
                        <span 
                          key={idx}
                          className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs"
                        >
                          {itemLabels[item] || item}
                        </span>
                      ))}
                    </div>
                  </div>
                  <ChevronLeft size={20} className="text-gray-400 transform -rotate-180" />
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield size={32} className="text-gray-400" />
              </div>
              <p className="text-gray-500">No access logs found</p>
              <p className="text-sm text-gray-400 mt-1">
                {filter !== 'all' ? 'Try changing your filter' : 'Your data has not been accessed yet'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">Access Details</h2>
                <button 
                  onClick={() => setSelectedLog(null)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-6">
              <div className="flex items-center gap-4">
                <div className={`w-16 h-16 rounded-xl flex items-center justify-center ${
                  selectedLog.accessType === 'emergency' ? 'bg-red-100' : 'bg-primary-100'
                }`}>
                  {selectedLog.accessType === 'emergency' ? (
                    <AlertTriangle size={28} className="text-red-600" />
                  ) : (
                    <User size={28} className="text-primary-600" />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{selectedLog.accessorName}</h3>
                  <p className="text-gray-500">{selectedLog.hospital}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500 mb-1">Access Type</p>
                  <p className="font-medium text-gray-900">{getAccessTypeLabel(selectedLog.accessType)}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500 mb-1">Access Duration</p>
                  <p className="font-medium text-gray-900">{selectedLog.expiryType}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500 mb-1">Date & Time</p>
                  <p className="font-medium text-gray-900">
                    {formatDate(selectedLog.accessedAt)}<br />
                    {formatTime(selectedLog.accessedAt)}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500 mb-1">Device</p>
                  <p className="font-medium text-gray-900">{selectedLog.device}</p>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700 mb-3">Data Accessed</p>
                <div className="flex flex-wrap gap-2">
                  {selectedLog.itemsAccessed.map((item, idx) => (
                    <span 
                      key={idx}
                      className="px-3 py-2 bg-primary-50 text-primary-700 rounded-lg text-sm flex items-center gap-2"
                    >
                      <CheckCircle2 size={14} />
                      {itemLabels[item] || item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-amber-50 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <Shield size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-amber-900">Privacy Note</p>
                    <p className="text-sm text-amber-700 mt-1">
                      This access has been logged and you will be notified of any future access by {selectedLog.accessorName}.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccessLogsScreen;
