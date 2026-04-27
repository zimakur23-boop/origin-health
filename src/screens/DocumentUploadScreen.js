import React, { useState, useRef } from 'react';
import Webcam from 'react-webcam';
import Tesseract from 'tesseract.js';
import { 
  ChevronLeft, 
  Camera, 
  Upload, 
  X, 
  FileText, 
  FlaskConical, 
  Pill, 
  Stethoscope,
  Scan,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Search,
  Calendar,
  Building2,
  User,
  AlertCircle,
  ChevronRight
} from 'lucide-react';

const DocumentUploadScreen = ({ isDesktop, onBack, onSave }) => {
  const [mode, setMode] = useState('select'); // 'select', 'camera', 'upload', 'processing', 'review'
  const [capturedImage, setCapturedImage] = useState(null);
  const [ocrText, setOcrText] = useState('');
  const [processingStatus, setProcessingStatus] = useState('');
  const [processingProgress, setProcessingProgress] = useState(0);
  const [detectedCategory, setDetectedCategory] = useState(null);
  const [detectedInfo, setDetectedInfo] = useState({});
  const [documentTitle, setDocumentTitle] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  
  const webcamRef = useRef(null);
  const fileInputRef = useRef(null);

  const categories = [
    { id: 'lab', label: 'Lab Report', icon: FlaskConical, color: 'bg-blue-100 text-blue-600', keywords: ['lab', 'laboratory', 'test', 'results', 'blood', 'urine', 'sugar', 'glucose', 'wbc', 'rbc', 'platelet', 'hemoglobin', 'cholesterol'] },
    { id: 'prescription', label: 'Prescription', icon: Pill, color: 'bg-amber-100 text-amber-600', keywords: ['prescription', 'rx', 'mg', 'tablet', 'capsule', 'dosage', 'take', 'daily', 'twice', 'thrice', 'dr.', 'doctor', 'prescribed'] },
    { id: 'diagnosis', label: 'Diagnosis', icon: Stethoscope, color: 'bg-emerald-100 text-emerald-600', keywords: ['diagnosis', 'diagnosed', 'condition', 'disease', 'syndrome', 'assessment', 'clinical', 'impression'] },
    { id: 'scan', label: 'Scan/Imaging', icon: Scan, color: 'bg-purple-100 text-purple-600', keywords: ['x-ray', 'mri', 'ct scan', 'ultrasound', 'radiology', 'imaging', 'scan', 'film', 'radiograph'] },
    { id: 'discharge', label: 'Discharge Summary', icon: FileText, color: 'bg-gray-100 text-gray-600', keywords: ['discharge', 'admission', 'hospital stay', 'treatment given', 'prognosis', 'follow up'] },
    { id: 'other', label: 'Other Document', icon: FileText, color: 'bg-gray-100 text-gray-600', keywords: [] }
  ];

  const videoConstraints = {
    width: 1280,
    height: 720,
    facingMode: 'environment'
  };

  const capture = () => {
    const imageSrc = webcamRef.current.getScreenshot();
    setCapturedImage(imageSrc);
    setMode('processing');
    processDocument(imageSrc, 'image');
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setCapturedImage(e.target.result);
        setMode('processing');
        processDocument(e.target.result, 'image');
      };
      reader.readAsDataURL(file);
    }
  };

  const autoCategorize = (text) => {
    const lowerText = text.toLowerCase();
    let bestMatch = { category: 'other', score: 0 };
    
    for (const category of categories) {
      if (category.id === 'other') continue;
      
      let score = 0;
      for (const keyword of category.keywords) {
        const regex = new RegExp(keyword, 'gi');
        const matches = lowerText.match(regex);
        if (matches) {
          score += matches.length;
        }
      }
      
      if (score > bestMatch.score) {
        bestMatch = { category: category.id, score };
      }
    }
    
    return bestMatch.category;
  };

  const extractMedicalInfo = (text) => {
    const info = {};
    
    // Extract dates
    const datePatterns = [
      /(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4})/g,
      /(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})/gi,
      /(\d{4}[/.-]\d{1,2}[/.-]\d{1,2})/g
    ];
    
    for (const pattern of datePatterns) {
      const dates = text.match(pattern);
      if (dates && !info.date) {
        info.date = dates[0];
        break;
      }
    }
    
    // Extract hospital/clinic names
    const hospitalPattern = /([A-Z][a-zA-Z\s]*(Hospital|Clinic|Medical Centre|Health Center))/g;
    const hospitals = text.match(hospitalPattern);
    if (hospitals) {
      info.hospital = hospitals[0];
    }
    
    // Extract doctor names (Dr. patterns)
    const doctorPattern = /(Dr\.?\s+[A-Z][a-zA-Z\s]*)/g;
    const doctors = text.match(doctorPattern);
    if (doctors) {
      info.doctor = doctors[0];
    }
    
    // Extract medications (mg patterns)
    const medicationPattern = /([A-Z][a-zA-Z]*\s+\d+\s*mg)/gi;
    const medications = text.match(medicationPattern);
    if (medications) {
      info.medications = medications.slice(0, 5);
    }
    
    // Extract test results (patterns like "123 mg/dL" or "45 %")
    const resultPattern = /(\d+(?:\.\d+)?\s*(?:mg\/dL|g\/dL|%|mmol\/L|U\/L|cells\/mm3))/gi;
    const results = text.match(resultPattern);
    if (results) {
      info.results = results.slice(0, 10);
    }
    
    return info;
  };

  const processDocument = async (imageData, type) => {
    setProcessingStatus('Initializing OCR engine...');
    setProcessingProgress(10);
    
    try {
      // Simulate progress steps
      const progressSteps = [
        { status: 'Analyzing image quality...', progress: 25, delay: 500 },
        { status: 'Running OCR recognition...', progress: 50, delay: 1500 },
        { status: 'Extracting text content...', progress: 75, delay: 1000 },
        { status: 'Analyzing medical data...', progress: 90, delay: 800 }
      ];
      
      for (const step of progressSteps) {
        setProcessingStatus(step.status);
        setProcessingProgress(step.progress);
        await new Promise(resolve => setTimeout(resolve, step.delay));
      }
      
      // Run actual OCR
      const result = await Tesseract.recognize(
        imageData,
        'eng',
        { logger: m => {
          if (m.status === 'recognizing text') {
            setProcessingProgress(50 + (m.progress * 40));
          }
        }}
      );
      
      const extractedText = result.data.text;
      setOcrText(extractedText);
      
      // Auto-categorize
      const category = autoCategorize(extractedText);
      setDetectedCategory(category);
      setSelectedCategory(category);
      
      // Extract medical info
      const info = extractMedicalInfo(extractedText);
      setDetectedInfo(info);
      
      // Auto-generate title
      const categoryLabel = categories.find(c => c.id === category)?.label || 'Document';
      const dateStr = info.date || new Date().toLocaleDateString('en-GB');
      setDocumentTitle(`${categoryLabel} - ${dateStr}`);
      
      setProcessingStatus('Complete!');
      setProcessingProgress(100);
      
      await new Promise(resolve => setTimeout(resolve, 500));
      setMode('review');
      
    } catch (error) {
      console.error('OCR Error:', error);
      setProcessingStatus('Error processing document. Please try again.');
    }
  };

  const handleSave = () => {
    const documentData = {
      id: `doc-${Date.now()}`,
      title: documentTitle,
      category: selectedCategory,
      image: capturedImage,
      ocrText: ocrText,
      extractedInfo: detectedInfo,
      uploadDate: new Date().toISOString(),
      source: 'patient-upload'
    };
    
    if (onSave) {
      onSave(documentData);
    }
    
    // Reset and go back
    resetState();
    if (onBack) onBack();
  };

  const resetState = () => {
    setMode('select');
    setCapturedImage(null);
    setOcrText('');
    setProcessingStatus('');
    setProcessingProgress(0);
    setDetectedCategory(null);
    setDetectedInfo({});
    setDocumentTitle('');
    setSelectedCategory('');
  };

  const renderSelectMode = () => (
    <div className="space-y-6">
      <div className="text-center">
        <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Scan size={40} className="text-primary-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Upload Medical Document</h2>
        <p className="text-gray-500">Scan or upload lab reports, prescriptions, and more</p>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={() => setMode('camera')}
          className="p-6 bg-white border-2 border-gray-200 rounded-2xl hover:border-primary-500 hover:bg-primary-50 transition-all text-center"
        >
          <Camera size={32} className="mx-auto mb-3 text-primary-600" />
          <p className="font-semibold text-gray-900">Take Photo</p>
          <p className="text-sm text-gray-500 mt-1">Use camera to scan</p>
        </button>
        
        <button
          onClick={() => fileInputRef.current?.click()}
          className="p-6 bg-white border-2 border-gray-200 rounded-2xl hover:border-primary-500 hover:bg-primary-50 transition-all text-center"
        >
          <Upload size={32} className="mx-auto mb-3 text-primary-600" />
          <p className="font-semibold text-gray-900">Upload File</p>
          <p className="text-sm text-gray-500 mt-1">Select from device</p>
        </button>
      </div>
      
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept="image/*,.pdf"
        className="hidden"
      />
      
      <div className="bg-blue-50 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <AlertCircle size={20} className="text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-blue-900">What you can upload:</p>
            <ul className="text-sm text-blue-700 mt-1 space-y-1">
              <li>• Lab test results (blood, urine, etc.)</li>
              <li>• Doctor prescriptions</li>
              <li>• Diagnosis reports</li>
              <li>• X-rays, MRI, CT scans</li>
              <li>• Discharge summaries</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );

  const renderCameraMode = () => (
    <div className="space-y-4">
      <div className="relative">
        <Webcam
          audio={false}
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          videoConstraints={videoConstraints}
          className="w-full rounded-2xl"
        />
        <div className="absolute top-4 left-4 right-4 flex justify-between">
          <button
            onClick={() => setMode('select')}
            className="p-2 bg-black/50 text-white rounded-lg"
          >
            <X size={20} />
          </button>
        </div>
        
        {/* Scan frame overlay */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 h-2/3 border-2 border-white/70 rounded-lg">
            <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-primary-500 -translate-x-1 -translate-y-1" />
            <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-primary-500 translate-x-1 -translate-y-1" />
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-primary-500 -translate-x-1 translate-y-1" />
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-primary-500 translate-x-1 translate-y-1" />
          </div>
        </div>
      </div>
      
      <div className="flex justify-center">
        <button
          onClick={capture}
          className="w-16 h-16 bg-primary-500 rounded-full flex items-center justify-center shadow-lg hover:bg-primary-600 transition-colors"
        >
          <div className="w-14 h-14 bg-white rounded-full" />
        </button>
      </div>
      
      <p className="text-center text-gray-500 text-sm">
        Position document within the frame and tap to capture
      </p>
    </div>
  );

  const renderProcessingMode = () => (
    <div className="space-y-8 py-12">
      <div className="text-center">
        <div className="relative w-24 h-24 mx-auto mb-6">
          <div className="absolute inset-0 border-4 border-primary-100 rounded-full" />
          <div 
            className="absolute inset-0 border-4 border-primary-500 rounded-full border-t-transparent"
            style={{ 
              transform: `rotate(${processingProgress * 3.6}deg)`,
              transition: 'transform 0.3s ease'
            }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            {processingProgress < 100 ? (
              <Loader2 size={32} className="text-primary-500 animate-spin" />
            ) : (
              <CheckCircle2 size={32} className="text-green-500" />
            )}
          </div>
        </div>
        
        <h3 className="text-xl font-bold text-gray-900 mb-2">
          {processingProgress < 100 ? 'Processing Document...' : 'Processing Complete!'}
        </h3>
        <p className="text-gray-500">{processingStatus}</p>
      </div>
      
      {/* Progress bar */}
      <div className="max-w-xs mx-auto">
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div 
            className="h-full bg-primary-500 rounded-full transition-all duration-300"
            style={{ width: `${processingProgress}%` }}
          />
        </div>
        <p className="text-center text-sm text-gray-500 mt-2">{processingProgress}%</p>
      </div>
      
      {capturedImage && (
        <div className="max-w-xs mx-auto">
          <img 
            src={capturedImage} 
            alt="Captured document" 
            className="w-full rounded-lg opacity-50"
          />
        </div>
      )}
    </div>
  );

  const renderReviewMode = () => {
    return (
      <div className="space-y-6">
        {/* Success header */}
        <div className="text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 size={32} className="text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Document Processed!</h2>
          <p className="text-gray-500">Review and save to your health vault</p>
        </div>
        
        {/* Document preview */}
        <div className="bg-white rounded-xl overflow-hidden border border-gray-200">
          <div className="relative">
            <img 
              src={capturedImage} 
              alt="Document" 
              className="w-full h-48 object-cover"
            />
            <button
              onClick={() => setMode('select')}
              className="absolute top-2 right-2 p-2 bg-black/50 text-white rounded-lg hover:bg-black/70"
            >
              <RotateCcw size={16} />
            </button>
          </div>
          
          {/* Title input */}
          <div className="p-4 border-b border-gray-100">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Document Title
            </label>
            <input
              type="text"
              value={documentTitle}
              onChange={(e) => setDocumentTitle(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Enter document title..."
            />
          </div>
        </div>
        
        {/* Category selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Document Category {detectedCategory && (
              <span className="text-green-600">(Auto-detected)</span>
            )}
          </label>
          <div className="grid grid-cols-2 gap-3">
            {categories.map(cat => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all ${
                    selectedCategory === cat.id
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-primary-300'
                  }`}
                >
                  <div className={`w-10 h-10 ${cat.color} rounded-lg flex items-center justify-center`}>
                    <Icon size={20} />
                  </div>
                  <span className="font-medium text-gray-900 text-sm">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        
        {/* Extracted information */}
        {(detectedInfo.date || detectedInfo.hospital || detectedInfo.doctor || detectedInfo.medications) && (
          <div className="bg-gray-50 rounded-xl p-4">
            <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Search size={18} className="text-primary-600" />
              Extracted Information
            </h4>
            <div className="space-y-2 text-sm">
              {detectedInfo.date && (
                <div className="flex items-center gap-2">
                  <Calendar size={14} className="text-gray-400" />
                  <span className="text-gray-600">Date:</span>
                  <span className="font-medium text-gray-900">{detectedInfo.date}</span>
                </div>
              )}
              {detectedInfo.hospital && (
                <div className="flex items-center gap-2">
                  <Building2 size={14} className="text-gray-400" />
                  <span className="text-gray-600">Hospital:</span>
                  <span className="font-medium text-gray-900">{detectedInfo.hospital}</span>
                </div>
              )}
              {detectedInfo.doctor && (
                <div className="flex items-center gap-2">
                  <User size={14} className="text-gray-400" />
                  <span className="text-gray-600">Doctor:</span>
                  <span className="font-medium text-gray-900">{detectedInfo.doctor}</span>
                </div>
              )}
              {detectedInfo.medications && (
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Pill size={14} className="text-gray-400" />
                    <span className="text-gray-600">Medications detected:</span>
                  </div>
                  <div className="flex flex-wrap gap-1 ml-6">
                    {detectedInfo.medications.map((med, idx) => (
                      <span key={idx} className="px-2 py-1 bg-white rounded text-gray-700 text-xs">
                        {med}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* OCR text preview (collapsible) */}
        <details className="bg-gray-50 rounded-xl overflow-hidden">
          <summary className="p-4 cursor-pointer font-medium text-gray-700 flex items-center justify-between">
            <span>View extracted text</span>
            <ChevronRight size={18} className="transform transition-transform" />
          </summary>
          <div className="px-4 pb-4">
            <textarea
              value={ocrText}
              readOnly
              rows={6}
              className="w-full p-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-600 font-mono"
            />
          </div>
        </details>
        
        {/* Action buttons */}
        <div className="flex gap-3 pt-4">
          <button
            onClick={() => setMode('select')}
            className="flex-1 py-3 border-2 border-gray-200 text-gray-700 font-semibold rounded-xl hover:bg-gray-50"
          >
            Retake
          </button>
          <button
            onClick={handleSave}
            className="flex-1 py-3 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600"
          >
            Save Document
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className={`bg-white border-b border-gray-200 ${isDesktop ? 'px-8 py-6' : 'px-4 py-4'}`}>
        <div className="flex items-center gap-4">
          {onBack && (
            <button 
              onClick={() => {
                if (mode === 'select') {
                  onBack();
                } else {
                  setMode('select');
                }
              }}
              className="p-2 hover:bg-gray-100 rounded-xl"
            >
              <ChevronLeft size={24} />
            </button>
          )}
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Upload Document</h1>
            <p className="text-gray-500">Scan and digitize medical records</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-2xl mx-auto">
          {mode === 'select' && renderSelectMode()}
          {mode === 'camera' && renderCameraMode()}
          {mode === 'processing' && renderProcessingMode()}
          {mode === 'review' && renderReviewMode()}
        </div>
      </div>
    </div>
  );
};

export default DocumentUploadScreen;
