import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import Header from '../components/Header';
import { getShareableSummary } from '../data/store';
import { User, Building2, MoreHorizontal, ChevronDown, Clock, Copy, Check } from 'lucide-react';

const ShareScreen = () => {
  const [recipientType, setRecipientType] = useState('doctor');
  const [accessType, setAccessType] = useState('view');
  const [expiresIn, setExpiresIn] = useState('7days');
  const [generatedLink, setGeneratedLink] = useState(null);
  const [copied, setCopied] = useState(false);

  const recipientTypes = [
    { id: 'doctor', icon: User, label: 'Doctor' },
    { id: 'hospital', icon: Building2, label: 'Hospital' },
    { id: 'other', icon: MoreHorizontal, label: 'Other' },
  ];

  const accessTypes = [
    { id: 'view', label: 'View Only', description: 'They can view your records but cannot edit.' },
    { id: 'edit', label: 'View & Add Notes', description: 'They can view and add notes to your records.' },
  ];

  const expiryOptions = [
    { id: '24h', label: '24 Hours' },
    { id: '7days', label: '7 Days' },
    { id: '30days', label: '30 Days' },
  ];

  const handleGenerateLink = () => {
    const data = getShareableSummary();
    const mockLink = `https://origin.health/share/${btoa(JSON.stringify({ ...data, expires: expiresIn })).slice(0, 20)}`;
    setGeneratedLink(mockLink);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const qrData = generatedLink || 'https://origin.health/share/demo';

  return (
    <div className="min-h-full bg-gray-50">
      <Header 
        title="Share Access" 
        showBack={false}
        showHelp={true}
      />
      
      <div className="px-4 pb-4 space-y-4">
        <p className="text-sm text-gray-600">
          Share your health records securely with doctors or hospitals.
        </p>

        {/* Recipient Type */}
        <div className="bg-white rounded-xl p-4">
          <label className="text-sm font-medium text-gray-700 block mb-3">Generate Access</label>
          <div className="flex gap-2">
            {recipientTypes.map((type) => {
              const Icon = type.icon;
              return (
                <button
                  key={type.id}
                  onClick={() => setRecipientType(type.id)}
                  className={`flex-1 flex flex-col items-center gap-2 p-3 rounded-xl border transition-colors ${
                    recipientType === type.id 
                      ? 'border-primary bg-primary/5 text-primary' 
                      : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Icon size={20} />
                  <span className="text-xs font-medium">{type.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Access Type */}
        <div className="bg-white rounded-xl p-4">
          <label className="text-sm font-medium text-gray-700 block mb-3">Access Type</label>
          <div className="relative">
            <select 
              value={accessType}
              onChange={(e) => setAccessType(e.target.value)}
              className="w-full appearance-none bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {accessTypes.map(type => (
                <option key={type.id} value={type.id}>{type.label}</option>
              ))}
            </select>
            <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
          <p className="text-xs text-gray-500 mt-2">
            {accessTypes.find(t => t.id === accessType)?.description}
          </p>
        </div>

        {/* Expires In */}
        <div className="bg-white rounded-xl p-4">
          <label className="text-sm font-medium text-gray-700 block mb-3">Expires In</label>
          <div className="relative">
            <select 
              value={expiresIn}
              onChange={(e) => setExpiresIn(e.target.value)}
              className="w-full appearance-none bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {expiryOptions.map(opt => (
                <option key={opt.id} value={opt.id}>{opt.label}</option>
              ))}
            </select>
            <Clock size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {/* Generate Button */}
        <button 
          onClick={handleGenerateLink}
          className="w-full bg-primary text-white font-semibold py-4 rounded-xl hover:bg-primary-dark active:scale-[0.98] transition-all"
        >
          Generate Access Link
        </button>

        {/* QR Code Section */}
        <div className="bg-white rounded-xl p-6 text-center">
          <h3 className="text-sm font-medium text-gray-900 mb-2">Or Share QR Code</h3>
          <p className="text-xs text-gray-500 mb-4">Let the doctor scan this code to access your records.</p>
          
          <div className="flex justify-center mb-4">
            <div className="p-4 bg-white rounded-xl shadow-lg border border-gray-100">
              <QRCodeSVG 
                value={qrData} 
                size={180}
                level="M"
                includeMargin={false}
              />
            </div>
          </div>

          {generatedLink && (
            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-500 mb-2">Access Link</p>
              <div className="flex items-center gap-2">
                <input 
                  type="text" 
                  value={generatedLink}
                  readOnly
                  className="flex-1 bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-600 truncate"
                />
                <button 
                  onClick={handleCopy}
                  className={`p-2 rounded-lg transition-colors ${
                    copied ? 'bg-green-100 text-green-600' : 'bg-primary/10 text-primary hover:bg-primary/20'
                  }`}
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="h-4"></div>
      </div>
    </div>
  );
};

export default ShareScreen;
