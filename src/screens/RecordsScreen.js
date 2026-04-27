import React, { useState } from 'react';
import Header from '../components/Header';
import RecordItem from '../components/RecordItem';
import { patientData } from '../data/store';
import { 
  Search, 
  FlaskConical, 
  Pill, 
  Stethoscope, 
  Scan, 
  FileText, 
  Plus
} from 'lucide-react';

const RecordsScreen = ({ isDesktop, onBack, onUploadClick, documents = [] }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const { records } = patientData;

  const filters = [
    { id: 'all', label: 'All', icon: FileText },
    { id: 'lab', label: 'Lab', icon: FlaskConical },
    { id: 'prescription', label: 'Rx', icon: Pill },
    { id: 'visit', label: 'Visits', icon: Stethoscope },
    { id: 'imaging', label: 'Scans', icon: Scan },
  ];

  const allRecords = [...records, ...documents.map(d => ({
    id: d.id,
    title: d.title,
    provider: d.extractedInfo?.hospital || d.extractedInfo?.doctor || 'Patient Upload',
    date: d.uploadDate,
    type: d.category,
    icon: d.category === 'lab' ? 'flask' : d.category === 'prescription' ? 'pill' : d.category === 'scan' ? 'scan' : 'file'
  }))];

  const filteredRecords = allRecords.filter(record => {
    const matchesSearch = 
      record.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      record.provider?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = activeFilter === 'all' || record.type === activeFilter;
    return matchesSearch && matchesFilter;
  });

  const groupedRecords = filteredRecords.reduce((acc, record) => {
    const date = new Date(record.date);
    const monthYear = date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    if (!acc[monthYear]) acc[monthYear] = [];
    acc[monthYear].push(record);
    return acc;
  }, {});

  return (
    <div className="min-h-full bg-gray-50">
      <Header 
        title="Medical Records" 
        showBack={!!onBack}
        onBack={onBack}
        isDesktop={isDesktop}
      />
      
      <div className={`${isDesktop ? 'p-8' : 'px-4 pb-4'} space-y-4`}>
        {/* Upload Button */}
        <button
          onClick={onUploadClick}
          className="w-full flex items-center justify-center gap-2 p-4 border-2 border-dashed border-primary-300 rounded-xl bg-primary-50/50 hover:bg-primary-50 transition-colors"
        >
          <Plus size={24} className="text-primary-600" />
          <span className="font-semibold text-primary-700">Upload Document</span>
          <span className="text-sm text-primary-600">(Scan or import)</span>
        </button>

        {/* Search Bar */}
        <div className="relative">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search records..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-gray-200 rounded-xl pl-12 pr-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        {/* Filter Chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {filters.map((filter) => {
            const Icon = filter.icon;
            return (
              <button
                key={filter.id}
                onClick={() => setActiveFilter(filter.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  activeFilter === filter.id
                    ? 'bg-primary text-white'
                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                <Icon size={16} />
                {filter.label}
              </button>
            );
          })}
        </div>

        {/* Records List */}
        <div className="space-y-6">
          {Object.entries(groupedRecords).length > 0 ? (
            Object.entries(groupedRecords).map(([monthYear, monthRecords]) => (
              <div key={monthYear}>
                <h3 className="text-sm font-semibold text-gray-500 mb-3 sticky top-0 bg-gray-50 py-2">
                  {monthYear}
                </h3>
                <div className="space-y-3">
                  {monthRecords.map(record => (
                    <RecordItem key={record.id} record={record} />
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText size={32} className="text-gray-400" />
              </div>
              <p className="text-gray-500 text-sm">No records found</p>
              <p className="text-gray-400 text-xs mt-1">Try adjusting your search or filters</p>
            </div>
          )}
        </div>

        <div className="h-4"></div>
      </div>
    </div>
  );
};

export default RecordsScreen;
