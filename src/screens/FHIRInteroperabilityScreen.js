import React, { useState } from 'react';
import Header from '../components/Header';
import fhirService, { SNOMED_CODES, LOINC_CODES } from '../services/fhirService';
import { 
  Database, Download, Upload, RefreshCw, CheckCircle, 
  AlertCircle, Globe, Shield, FileText,
  Activity, Plus
} from 'lucide-react';

const FHIRInteroperabilityScreen = ({ onNavigate, patientData }) => {
  const [activeTab, setActiveTab] = useState('export');
  const [selectedCases, setSelectedCases] = useState([]);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState(null);

  // Mock clinical cases for export demo
  const mockCases = [
    {
      id: 'case-001',
      title: 'Hypertension Follow-up',
      hospital: 'Nairobi Hospital',
      date: '2024-01-15',
      events: [
        { type: 'observation', title: 'Blood pressure reading: 140/90 mmHg', date: '2024-01-15', trust: 95 },
        { type: 'diagnosis', title: 'Essential hypertension', date: '2024-01-15', trust: 90 },
        { type: 'medication', title: 'Amlodipine 5mg prescribed', date: '2024-01-15', trust: 100 }
      ]
    },
    {
      id: 'case-002',
      title: 'Malaria Treatment',
      hospital: 'Aga Khan University Hospital',
      date: '2023-12-10',
      events: [
        { type: 'test_ordered', title: 'Rapid malaria test ordered', date: '2023-12-10', trust: 100 },
        { type: 'result', title: 'Malaria test: Positive for P. falciparum', date: '2023-12-10', trust: 95 },
        { type: 'medication', title: 'Artemether/lumefantrine prescribed', date: '2023-12-10', trust: 100 }
      ]
    }
  ];

  const handleExportFHIR = () => {
    setIsExporting(true);
    
    setTimeout(() => {
      const casesToExport = selectedCases.length > 0 
        ? mockCases.filter(c => selectedCases.includes(c.id))
        : mockCases;

      const patient = {
        healthId: patientData?.healthId || 'ORIGIN-KE-123456789',
        name: patientData?.name || 'Brian Otieno',
        gender: patientData?.gender || 'male',
        dateOfBirth: patientData?.dateOfBirth || '1992-06-15',
        phone: patientData?.phone
      };

      const fhirBundles = casesToExport.map(clinicalCase => ({
        ...clinicalCase,
        events: clinicalCase.events.map(e => ({
          id: `evt-${Math.random().toString(36).substr(2, 9)}`,
          event_type: e.type,
          clinicalNote: e.title,
          createdAt: e.date,
          trust_score: e.trust
        }))
      }));

      const bundle = fhirService.exportMultipleCasesToFHIR(fhirBundles, patient);
      
      fhirService.downloadFHIRBundle(
        bundle, 
        `origin-health-fhir-export-${new Date().toISOString().split('T')[0]}.json`
      );
      
      setIsExporting(false);
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3000);
    }, 1000);
  };

  const handleImportFHIR = () => {
    try {
      const bundle = JSON.parse(importText);
      const validation = fhirService.validateFHIRBundle(bundle);
      
      if (!validation.valid) {
        setImportStatus({
          type: 'error',
          message: `Validation failed: ${validation.errors.join(', ')}`
        });
        return;
      }

      // Process the bundle
      const _patientEntry = bundle.entry?.find(e => e.resource?.resourceType === 'Patient');
      const conditions = bundle.entry?.filter(e => e.resource?.resourceType === 'Condition');
      const observations = bundle.entry?.filter(e => e.resource?.resourceType === 'Observation');

      setImportStatus({
        type: 'success',
        message: `Successfully validated! Found: 1 Patient, ${conditions?.length || 0} Conditions, ${observations?.length || 0} Observations`
      });
    } catch (error) {
      setImportStatus({
        type: 'error',
        message: `Invalid JSON: ${error.message}`
      });
    }
  };

  const connectedHospitals = [
    { name: 'Nairobi Hospital', system: 'Epic', status: 'connected', lastSync: '2 hours ago' },
    { name: 'Aga Khan University Hospital', system: 'Cerner', status: 'connected', lastSync: '1 day ago' },
    { name: 'Kenyatta National Hospital', system: 'Custom', status: 'pending', lastSync: null }
  ];

  const snomedCategories = [
    { name: 'Conditions', codes: Object.entries(SNOMED_CODES).slice(0, 6) },
    { name: 'Lab Tests', codes: Object.entries(SNOMED_CODES).slice(10, 15) },
    { name: 'Medications', codes: Object.entries(SNOMED_CODES).slice(15, 19) }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Header 
        title="FHIR Interoperability" 
        onNavigate={onNavigate}
        showBack={true}
      />

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Header Section */}
        <div className="bg-white rounded-2xl p-6 mb-6 border border-gray-100">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center">
              <Globe size={28} className="text-blue-600" />
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-gray-900">Health Data Interoperability</h2>
              <p className="text-gray-600">
                Exchange health data with other hospitals using HL7 FHIR R4 standard
              </p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-green-50 rounded-lg">
              <Shield size={18} className="text-green-600" />
              <span className="text-sm font-medium text-green-700">FHIR R4 Compliant</span>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-4 mt-6 pt-6 border-t border-gray-100">
            {[
              { label: 'FHIR Exports', value: '12', icon: Download },
              { label: 'FHIR Imports', value: '3', icon: Upload },
              { label: 'Connected Systems', value: '2', icon: Globe },
              { label: 'SNOMED CT Codes', value: '25+', icon: Database }
            ].map((stat, idx) => (
              <div key={idx} className="text-center">
                <div className="w-10 h-10 bg-gray-50 rounded-lg flex items-center justify-center mx-auto mb-2">
                  <stat.icon size={20} className="text-gray-600" />
                </div>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                <p className="text-sm text-gray-500">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {[
            { id: 'export', label: 'Export to FHIR', icon: Download },
            { id: 'import', label: 'Import FHIR', icon: Upload },
            { id: 'connections', label: 'Connected Systems', icon: Globe },
            { id: 'terminology', label: 'Terminology', icon: Database }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <tab.icon size={18} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Export Tab */}
        {activeTab === 'export' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-gray-100">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FileText size={20} className="text-blue-600" />
                Select Cases to Export
              </h3>
              
              <div className="space-y-3">
                {mockCases.map(case_ => (
                  <label 
                    key={case_.id}
                    className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCases.includes(case_.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedCases([...selectedCases, case_.id]);
                        } else {
                          setSelectedCases(selectedCases.filter(id => id !== case_.id));
                        }
                      }}
                      className="mt-1 w-5 h-5 rounded border-gray-300 text-blue-600"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="font-medium text-gray-900">{case_.title}</h4>
                        <span className="text-sm text-gray-500">{case_.date}</span>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{case_.hospital}</p>
                      <div className="flex flex-wrap gap-2">
                        {case_.events.map((evt, i) => (
                          <span 
                            key={i}
                            className="text-xs px-2 py-1 bg-white rounded-full text-gray-600"
                          >
                            {evt.type}
                          </span>
                        ))}
                      </div>
                    </div>
                  </label>
                ))}
              </div>

              <div className="mt-6 pt-6 border-t border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">
                      {selectedCases.length} cases selected for export
                    </p>
                    <p className="text-xs text-gray-500">
                      FHIR Bundle will include Patient, Conditions, Observations, and Encounters
                    </p>
                  </div>
                  <button
                    onClick={handleExportFHIR}
                    disabled={isExporting}
                    className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 transition-all"
                  >
                    {isExporting ? (
                      <RefreshCw size={20} className="animate-spin" />
                    ) : exportSuccess ? (
                      <CheckCircle size={20} />
                    ) : (
                      <Download size={20} />
                    )}
                    {isExporting ? 'Exporting...' : exportSuccess ? 'Exported!' : 'Export FHIR Bundle'}
                  </button>
                </div>
              </div>
            </div>

            {/* What is FHIR */}
            <div className="bg-blue-50 rounded-2xl p-6">
              <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                <Activity size={20} />
                Why FHIR Matters
              </h4>
              <div className="grid grid-cols-3 gap-4">
                {[
                  {
                    title: 'Semantic Interoperability',
                    desc: 'Data has consistent meaning across all systems'
                  },
                  {
                    title: 'Global Standard',
                    desc: 'Adopted by 35+ countries worldwide'
                  },
                  {
                    title: 'Future Proof',
                    desc: 'HL7 standard ensures long-term compatibility'
                  }
                ].map((item, i) => (
                  <div key={i} className="bg-white rounded-xl p-4">
                    <h5 className="font-medium text-gray-900 mb-1">{item.title}</h5>
                    <p className="text-sm text-gray-600">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Import Tab */}
        {activeTab === 'import' && (
          <div className="bg-white rounded-2xl p-6 border border-gray-100">
            <h3 className="font-semibold text-gray-900 mb-4">Import FHIR Bundle</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Paste FHIR JSON Bundle
                </label>
                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder={`{\n  "resourceType": "Bundle",\n  "type": "collection",\n  "entry": [...]\n}`}
                  className="w-full h-64 p-4 font-mono text-sm bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {importStatus && (
                <div className={`p-4 rounded-xl flex items-center gap-3 ${
                  importStatus.type === 'success' ? 'bg-green-50' : 'bg-red-50'
                }`}>
                  {importStatus.type === 'success' ? (
                    <CheckCircle size={20} className="text-green-600" />
                  ) : (
                    <AlertCircle size={20} className="text-red-600" />
                  )}
                  <p className={importStatus.type === 'success' ? 'text-green-700' : 'text-red-700'}>
                    {importStatus.message}
                  </p>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  onClick={handleImportFHIR}
                  disabled={!importText.trim()}
                  className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 transition-all"
                >
                  <Upload size={20} />
                  Validate & Import
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Connections Tab */}
        {activeTab === 'connections' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-semibold text-gray-900">Connected Healthcare Systems</h3>
                <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-all">
                  <Plus size={18} />
                  Add Connection
                </button>
              </div>

              <div className="space-y-3">
                {connectedHospitals.map((hospital, idx) => (
                  <div 
                    key={idx}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-xl"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        hospital.status === 'connected' ? 'bg-green-100' : 'bg-yellow-100'
                      }`}>
                        <Globe size={20} className={
                          hospital.status === 'connected' ? 'text-green-600' : 'text-yellow-600'
                        } />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">{hospital.name}</h4>
                        <p className="text-sm text-gray-600">
                          {hospital.system} • {hospital.status === 'connected' ? 
                            `Last sync: ${hospital.lastSync}` : 'Connection pending'}
                        </p>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      hospital.status === 'connected' 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {hospital.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gray-100 rounded-2xl p-6">
              <h4 className="font-semibold text-gray-900 mb-3">How FHIR Connections Work</h4>
              <ol className="space-y-3 text-sm text-gray-700">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">1</span>
                  <span>Hospital requests access to your health records via FHIR API</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">2</span>
                  <span>You approve and authorize access (granular permissions)</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">3</span>
                  <span>Data is exchanged in FHIR format with SNOMED CT terminology</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">4</span>
                  <span>All access is logged for your review</span>
                </li>
              </ol>
            </div>
          </div>
        )}

        {/* Terminology Tab */}
        {activeTab === 'terminology' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-gray-100">
              <h3 className="font-semibold text-gray-900 mb-4">SNOMED CT Terminology</h3>
              <p className="text-gray-600 mb-6">
                ORIGIN uses SNOMED CT (Systematized Nomenclature of Medicine - Clinical Terms) 
                to ensure clinical concepts have consistent meaning across all systems.
              </p>

              <div className="space-y-4">
                {snomedCategories.map((category, idx) => (
                  <div key={idx}>
                    <h4 className="font-medium text-gray-900 mb-3">{category.name}</h4>
                    <div className="grid grid-cols-2 gap-3">
                      {category.codes.map(([key, value]) => (
                        <div 
                          key={key}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                        >
                          <div>
                            <p className="font-medium text-gray-900">{value.display}</p>
                            <p className="text-xs text-gray-500">{key.replace(/_/g, ' ')}</p>
                          </div>
                          <code className="text-xs bg-white px-2 py-1 rounded text-blue-600">
                            {value.code}
                          </code>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-blue-50 rounded-2xl p-6">
              <h4 className="font-semibold text-blue-900 mb-3">LOINC Codes</h4>
              <p className="text-sm text-blue-700 mb-4">
                Laboratory and clinical observation codes used for standardized test results.
              </p>
              <div className="grid grid-cols-3 gap-3">
                {Object.entries(LOINC_CODES).slice(0, 6).map(([key, code]) => (
                  <div key={key} className="bg-white rounded-lg p-3">
                    <p className="text-xs text-gray-500 uppercase mb-1">{key.replace(/_/g, ' ')}</p>
                    <code className="text-sm text-blue-600">{code}</code>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FHIRInteroperabilityScreen;
