import React, { useState, useMemo } from 'react';
import { 
  ChevronLeft, 
  Search, 
  X, 
  FlaskConical, 
  Pill, 
  Stethoscope,
  FileText,
  Clock,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  User,
  Filter
} from 'lucide-react';
import { patientData } from '../data/store';

const SearchScreen = ({ isDesktop, onBack, documents = [] }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [recentSearches, setRecentSearches] = useState([
    'malaria treatment',
    'blood sugar results',
    'Dr. Kimani',
    'last antibiotics'
  ]);

  const { records, healthSummary, visitTabs } = patientData;

  // Build comprehensive search index
  const searchIndex = useMemo(() => {
    const items = [];

    // Add records
    records.forEach(record => {
      items.push({
        id: record.id,
        type: 'record',
        title: record.title,
        category: record.type,
        provider: record.provider,
        date: record.date,
        content: record.title + ' ' + record.provider + ' ' + record.notes,
        icon: record.icon,
        data: record
      });
    });

    // Add documents
    documents.forEach(doc => {
      items.push({
        id: doc.id,
        type: 'document',
        title: doc.title,
        category: doc.category,
        provider: doc.extractedInfo?.hospital || doc.extractedInfo?.doctor || 'Patient Upload',
        date: doc.uploadDate,
        content: doc.title + ' ' + doc.ocrText + ' ' + (doc.extractedInfo?.hospital || '') + ' ' + (doc.extractedInfo?.doctor || ''),
        icon: doc.category === 'lab' ? 'flask' : doc.category === 'prescription' ? 'pill' : 'file',
        data: doc
      });
    });

    // Add conditions
    healthSummary.conditions.forEach(condition => {
      items.push({
        id: `cond-${condition.id}`,
        type: 'condition',
        title: condition.name,
        category: 'condition',
        provider: condition.diagnosedBy,
        date: condition.diagnosedDate,
        content: condition.name + ' ' + condition.diagnosedBy + ' ' + condition.diagnosedAt + ' ' + condition.treatmentPlan + ' ' + condition.symptoms?.join(' '),
        icon: 'heart',
        data: condition
      });
    });

    // Add medications
    healthSummary.medications.forEach(med => {
      items.push({
        id: `med-${med.id}`,
        type: 'medication',
        title: med.name,
        category: 'medication',
        provider: med.prescribedBy,
        date: med.startDate,
        content: med.name + ' ' + med.dosage + ' ' + med.frequency + ' ' + med.prescribedBy + ' ' + med.purpose,
        icon: 'pill',
        data: med
      });
    });

    // Add allergies
    healthSummary.allergies.forEach(allergy => {
      items.push({
        id: `allergy-${allergy.id}`,
        type: 'allergy',
        title: allergy.name,
        category: 'allergy',
        provider: allergy.diagnosedBy,
        date: allergy.diagnosedDate,
        content: allergy.name + ' ' + allergy.reaction + ' ' + allergy.diagnosedBy + ' ' + allergy.alternatives?.join(' '),
        icon: 'alert',
        data: allergy
      });
    });

    // Add visit tabs
    visitTabs.forEach(visit => {
      items.push({
        id: visit.id,
        type: 'visit',
        title: `${visit.hospitalName} - ${visit.department}`,
        category: 'visit',
        provider: visit.doctor,
        date: visit.openedAt,
        content: visit.hospitalName + ' ' + visit.department + ' ' + visit.doctor + ' ' + visit.timeline.map(t => t.title).join(' '),
        icon: 'stethoscope',
        data: visit
      });
    });

    return items;
  }, [records, documents, healthSummary, visitTabs]);

  // Perform search
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];

    const query = searchQuery.toLowerCase();
    const queryTerms = query.split(' ').filter(t => t.length > 2);

    return searchIndex
      .map(item => {
        let score = 0;
        const content = item.content.toLowerCase();
        const title = item.title.toLowerCase();

        // Exact match in title gets highest score
        if (title.includes(query)) score += 100;

        // Match all query terms
        const matchingTerms = queryTerms.filter(term => 
          content.includes(term) || title.includes(term)
        );
        score += matchingTerms.length * 10;

        // Partial matches
        if (queryTerms.some(term => title.includes(term))) score += 20;
        if (queryTerms.some(term => content.includes(term))) score += 5;

        // Date recency boost (for items within last year)
        const itemDate = new Date(item.date);
        const oneYearAgo = new Date();
        oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
        if (itemDate > oneYearAgo) score += 5;

        return { ...item, score, matchCount: matchingTerms.length };
      })
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 50);
  }, [searchQuery, searchIndex]);

  // Group results by type
  const groupedResults = useMemo(() => {
    const groups = {};
    searchResults.forEach(item => {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    });
    return groups;
  }, [searchResults]);

  // Get category icon
  const getCategoryIcon = (iconName) => {
    const icons = {
      flask: FlaskConical,
      pill: Pill,
      stethoscope: Stethoscope,
      scan: FileText,
      file: FileText,
      heart: TrendingUp,
      alert: AlertCircle
    };
    return icons[iconName] || FileText;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    if (query && !recentSearches.includes(query)) {
      setRecentSearches(prev => [query, ...prev.slice(0, 4)]);
    }
  };

  const renderResultItem = (item) => {
    const Icon = getCategoryIcon(item.icon);
    const colors = {
      lab: 'bg-blue-100 text-blue-600',
      prescription: 'bg-amber-100 text-amber-600',
      visit: 'bg-emerald-100 text-emerald-600',
      condition: 'bg-red-100 text-red-600',
      medication: 'bg-purple-100 text-purple-600',
      allergy: 'bg-orange-100 text-orange-600',
      document: 'bg-gray-100 text-gray-600'
    };

    return (
      <button
        key={item.id}
        className="w-full flex items-start gap-4 p-4 bg-white rounded-xl shadow-soft border border-gray-100 hover:shadow-medium transition-all text-left"
      >
        <div className={`w-12 h-12 ${colors[item.category] || colors.document} rounded-xl flex items-center justify-center flex-shrink-0`}>
          <Icon size={22} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900 truncate">{item.title}</h3>
            <span className="text-xs text-gray-400">{formatDate(item.date)}</span>
          </div>
          <p className="text-sm text-gray-500 mt-1">{item.provider}</p>
          {item.matchCount > 0 && (
            <span className="inline-flex items-center gap-1 mt-2 text-xs text-primary-600 bg-primary-50 px-2 py-1 rounded-full">
              <TrendingUp size={12} />
              {item.matchCount} matches
            </span>
          )}
        </div>
        <ChevronRight size={20} className="text-gray-400 flex-shrink-0" />
      </button>
    );
  };

  const renderSearchSuggestions = () => (
    <div className="space-y-6">
      {/* Recent Searches */}
      {recentSearches.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-500 mb-3">Recent Searches</h3>
          <div className="flex flex-wrap gap-2">
            {recentSearches.map((search, idx) => (
              <button
                key={idx}
                onClick={() => handleSearch(search)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-full text-sm text-gray-700 hover:bg-gray-200"
              >
                <Clock size={14} />
                {search}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Suggested Searches */}
      <div>
        <h3 className="text-sm font-medium text-gray-500 mb-3">Try Searching For</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={() => handleSearch('malaria treatment')}
            className="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-xl hover:border-primary-500 hover:bg-primary-50 transition-all text-left"
          >
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Search size={20} className="text-blue-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Malaria treatments</p>
              <p className="text-sm text-gray-500">Find all related records</p>
            </div>
          </button>
          
          <button
            onClick={() => handleSearch('blood sugar')}
            className="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-xl hover:border-primary-500 hover:bg-primary-50 transition-all text-left"
          >
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <FlaskConical size={20} className="text-red-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Blood sugar results</p>
              <p className="text-sm text-gray-500">Lab reports & trends</p>
            </div>
          </button>
          
          <button
            onClick={() => handleSearch('Dr. Kimani')}
            className="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-xl hover:border-primary-500 hover:bg-primary-50 transition-all text-left"
          >
            <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
              <User size={20} className="text-emerald-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Dr. Kimani visits</p>
              <p className="text-sm text-gray-500">All consultations</p>
            </div>
          </button>
          
          <button
            onClick={() => handleSearch('antibiotics')}
            className="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-xl hover:border-primary-500 hover:bg-primary-50 transition-all text-left"
          >
            <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
              <Pill size={20} className="text-amber-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Antibiotics history</p>
              <p className="text-sm text-gray-500">Prescriptions taken</p>
            </div>
          </button>
        </div>
      </div>

      {/* Search Tips */}
      <div className="bg-blue-50 rounded-xl p-4">
        <h3 className="text-sm font-medium text-blue-900 mb-2 flex items-center gap-2">
          <AlertCircle size={16} />
          Search Tips
        </h3>
        <ul className="text-sm text-blue-700 space-y-1">
          <li>• Search by condition: "diabetes", "hypertension"</li>
          <li>• Search by doctor: "Dr. Kimani", "Dr. Omondi"</li>
          <li>• Search by hospital: "Nairobi Hospital"</li>
          <li>• Search by medication: "Metformin", "antibiotics"</li>
          <li>• Search by symptom: "chest pain", "fever"</li>
        </ul>
      </div>
    </div>
  );

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className={`bg-white border-b border-gray-200 ${isDesktop ? 'px-8 py-6' : 'px-4 py-4'}`}>
        <div className="flex items-center gap-4">
          {onBack && (
            <button 
              onClick={onBack}
              className="p-2 hover:bg-gray-100 rounded-xl"
            >
              <ChevronLeft size={24} />
            </button>
          )}
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">Smart Search</h1>
            <p className="text-gray-500">Search across all your health records</p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mt-6 max-w-2xl">
          <div className="relative">
            <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search anything... (e.g., 'malaria treatment', 'Dr. Kimani', 'blood sugar')"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch(searchQuery)}
              className="w-full pl-12 pr-24 py-4 bg-gray-100 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-20 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
              >
                <X size={18} />
              </button>
            )}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg transition-colors ${
                showFilters ? 'bg-primary-100 text-primary-600' : 'text-gray-400 hover:bg-gray-200'
              }`}
            >
              <Filter size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-3xl mx-auto">
          {!searchQuery ? (
            renderSearchSuggestions()
          ) : searchResults.length > 0 ? (
            <div className="space-y-6">
              {/* Results Summary */}
              <div className="flex items-center justify-between">
                <p className="text-gray-600">
                  Found <span className="font-semibold text-gray-900">{searchResults.length}</span> results for "{searchQuery}"
                </p>
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-sm text-primary-600 hover:text-primary-700"
                >
                  Clear search
                </button>
              </div>

              {/* Grouped Results */}
              {Object.entries(groupedResults).map(([category, items]) => (
                <div key={category}>
                  <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">
                    {category} ({items.length})
                  </h3>
                  <div className="space-y-3">
                    {items.map(renderResultItem)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search size={32} className="text-gray-400" />
              </div>
              <p className="text-gray-500">No results found for "{searchQuery}"</p>
              <p className="text-sm text-gray-400 mt-1">Try different keywords or check spelling</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SearchScreen;
