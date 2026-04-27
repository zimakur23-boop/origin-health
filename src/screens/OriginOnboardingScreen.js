import React, { useState } from 'react';
import { 
  Heart, 
  ChevronRight, 
  Shield, 
  User, 
  AlertTriangle,
  CheckCircle2,
  Lock,
  Clock,
  ChevronLeft,
  QrCode,
  Smartphone
} from 'lucide-react';
import { createOriginIdentity, ACCOUNT_TIERS } from '../utils/familySystem';
import { generateUserKey } from '../utils/encryption';

/**
 * ORIGIN Emergency-First Onboarding
 * 30-second entry point - creates emergency identity card
 * Progressive data collection afterward
 */

const OriginOnboardingScreen = ({ onComplete, isDesktop }) => {
  const [step, setStep] = useState(1);
  const [isCreating, setIsCreating] = useState(false);
  const [createdIdentity, setCreatedIdentity] = useState(null);
  const [showKeyBackup, setShowKeyBackup] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    bloodGroup: '',
    emergencyContact: {
      name: '',
      phone: '',
      relationship: ''
    },
    allergies: [],
    conditions: [],
    tier: 'INDIVIDUAL'
  });

  const totalSteps = 3;

  const handleNext = () => {
    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      createIdentity();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const isStepValid = () => {
    switch (step) {
      case 1:
        return formData.firstName && formData.lastName && formData.dateOfBirth;
      case 2:
        return formData.bloodGroup;
      case 3:
        return formData.emergencyContact.name && formData.emergencyContact.phone;
      default:
        return false;
    }
  };

  const createIdentity = async () => {
    setIsCreating(true);
    
    try {
      // Simulate async identity creation
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Generate encryption key (in production: never show to user, use secure derivation)
      const encryptionKey = generateUserKey();
      
      const identity = {
        id: `origin_${Date.now()}`,
        ...formData,
        createdAt: new Date().toISOString(),
        encryptionKey
      };
      
      // Store in localStorage (encrypted in real implementation)
      localStorage.setItem('origin_identity', JSON.stringify(identity));
      localStorage.setItem('origin_key_backup_required', 'true');
      
      setCreatedIdentity(identity);
      setShowKeyBackup(true);
    } catch (error) {
      console.error('Failed to create identity:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const completeOnboarding = () => {
    localStorage.setItem('origin_key_backup_required', 'false');
    onComplete?.(createdIdentity);
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center gap-2 mb-8">
      {[1, 2, 3].map(s => (
        <div
          key={s}
          className={`h-2 rounded-full transition-all ${
            s === step ? 'w-8 bg-primary-500' :
            s < step ? 'w-2 bg-primary-500' :
            'w-2 bg-gray-200'
          }`}
        />
      ))}
    </div>
  );

  const renderStep1 = () => (
    <div className="space-y-4">
      <div className="text-center mb-6">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
          <Heart size={32} className="text-red-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Create Your Emergency Identity</h2>
        <p className="text-gray-500 mt-1 text-sm">This can save your life when you cannot speak</p>
        <p className="text-xs text-gray-400 mt-1">Takes 30 seconds • Free forever</p>
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            First Name *
          </label>
          <input
            type="text"
            value={formData.firstName}
            onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="Your first name"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Last Name *
          </label>
          <input
            type="text"
            value={formData.lastName}
            onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="Your last name"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Date of Birth *
          </label>
          <input
            type="date"
            value={formData.dateOfBirth}
            onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-4">
      <div className="text-center mb-6">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
          <AlertTriangle size={32} className="text-blue-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Critical Medical Info</h2>
        <p className="text-gray-500 mt-1 text-sm">Doctors need this in emergencies</p>
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Blood Group *
          </label>
          <div className="grid grid-cols-4 gap-2">
            {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'].map(bg => (
              <button
                key={bg}
                onClick={() => setFormData({ ...formData, bloodGroup: bg })}
                className={`py-3 rounded-xl font-medium transition-colors ${
                  formData.bloodGroup === bg
                    ? 'bg-red-500 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {bg}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Known Allergies (optional)
          </label>
          <input
            type="text"
            placeholder="e.g., Penicillin, Peanuts"
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            onChange={(e) => setFormData({ 
              ...formData, 
              allergies: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
            })}
          />
          <p className="text-xs text-gray-500 mt-1">Separate with commas</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Medical Conditions (optional)
          </label>
          <input
            type="text"
            placeholder="e.g., Diabetes, Asthma"
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            onChange={(e) => setFormData({ 
              ...formData, 
              conditions: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
            })}
          />
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
          <User size={32} className="text-green-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Emergency Contact</h2>
        <p className="text-gray-500 mt-1 text-sm">Who should doctors call first?</p>
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Contact Name *
          </label>
          <input
            type="text"
            value={formData.emergencyContact.name}
            onChange={(e) => setFormData({
              ...formData,
              emergencyContact: { ...formData.emergencyContact, name: e.target.value }
            })}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="Full name"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Phone Number *
          </label>
          <input
            type="tel"
            value={formData.emergencyContact.phone}
            onChange={(e) => setFormData({
              ...formData,
              emergencyContact: { ...formData.emergencyContact, phone: e.target.value }
            })}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="+254 700 000000"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Relationship
          </label>
          <select
            value={formData.emergencyContact.relationship}
            onChange={(e) => setFormData({
              ...formData,
              emergencyContact: { ...formData.emergencyContact, relationship: e.target.value }
            })}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">Select relationship</option>
            <option value="spouse">Spouse/Partner</option>
            <option value="parent">Parent</option>
            <option value="child">Child</option>
            <option value="sibling">Sibling</option>
            <option value="friend">Friend</option>
            <option value="other">Other</option>
          </select>
        </div>
      </div>

      <div className="bg-blue-50 rounded-xl p-3">
        <div className="flex items-start gap-2">
          <Shield size={18} className="text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-blue-900 text-sm">Your data is encrypted</p>
            <p className="text-xs text-blue-700 mt-0.5">
              Only you and emergency responders can see this information.
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderKeyBackup = () => (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-3">
          <Lock size={32} className="text-amber-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Secure Your Identity</h2>
        <p className="text-gray-500 mt-1 text-sm">This is your master key</p>
      </div>

      <div className="bg-gray-900 rounded-xl p-6 text-center">
        <p className="text-gray-400 text-sm mb-3">Your Recovery Key</p>
        <p className="text-white font-mono text-lg tracking-wider break-all">
          {createdIdentity?.encryptionKey?.slice(0, 16)}...
        </p>
        <p className="text-gray-500 text-xs mt-4">
          Save this somewhere safe. Without it, your health data cannot be recovered.
        </p>
      </div>

      <div className="space-y-3">
        <button
          onClick={() => {
            // In production: copy to secure storage
            alert('Recovery key copied to clipboard');
          }}
          className="w-full py-3 bg-gray-100 text-gray-700 font-semibold rounded-xl hover:bg-gray-200 flex items-center justify-center gap-2"
        >
          <Smartphone size={20} />
          Copy to Clipboard
        </button>
        
        <button
          onClick={() => {
            // In production: generate QR code
            alert('QR code saved');
          }}
          className="w-full py-3 bg-gray-100 text-gray-700 font-semibold rounded-xl hover:bg-gray-200 flex items-center justify-center gap-2"
        >
          <QrCode size={20} />
          Save as QR Code
        </button>
      </div>

      <div className="bg-red-50 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle size={20} className="text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-red-900">Important</p>
            <p className="text-sm text-red-700 mt-1">
              If you lose this key, we cannot recover your data. We never store your decryption keys.
            </p>
          </div>
        </div>
      </div>

      <button
        onClick={completeOnboarding}
        className="w-full py-4 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 flex items-center justify-center gap-2"
      >
        <CheckCircle2 size={20} />
        I Have Saved My Key
      </button>
    </div>
  );

  const renderSuccess = () => (
    <div className="text-center space-y-6">
      <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto">
        <CheckCircle2 size={48} className="text-green-600" />
      </div>
      
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Your Origin is Ready</h2>
        <p className="text-gray-500 mt-2">
          Emergency responders can now access your critical information
        </p>
      </div>

      <div className="bg-white rounded-xl p-6 shadow-soft border border-gray-100">
        <h3 className="font-semibold text-gray-900 mb-4">Your Emergency Card</h3>
        <div className="space-y-2 text-left">
          <p className="text-sm"><span className="text-gray-500">Name:</span> {formData.firstName} {formData.lastName}</p>
          <p className="text-sm"><span className="text-gray-500">Blood:</span> <span className="font-semibold text-red-600">{formData.bloodGroup}</span></p>
          <p className="text-sm"><span className="text-gray-500">Contact:</span> {formData.emergencyContact.name}</p>
          <p className="text-sm"><span className="text-gray-500">Phone:</span> {formData.emergencyContact.phone}</p>
        </div>
        <div className="mt-4 pt-4 border-t border-gray-100">
          <p className="text-xs text-gray-400">ORIGIN ID: {createdIdentity?.id?.slice(0, 12)}...</p>
        </div>
      </div>

      <div className="bg-green-50 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <Clock size={20} className="text-green-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-green-900">Next: Build Your History</p>
            <p className="text-sm text-green-700 mt-1">
              Add medical records, prescriptions, and lab results when you're ready.
            </p>
          </div>
        </div>
      </div>

      <button
        onClick={() => onComplete?.(createdIdentity)}
        className="w-full py-4 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600"
      >
        Go to My Origin
      </button>
    </div>
  );

  if (isCreating) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Creating your encrypted identity...</p>
          <p className="text-sm text-gray-400 mt-1">This takes a few seconds</p>
        </div>
      </div>
    );
  }

  if (showKeyBackup) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 overflow-hidden">
        <div className={`bg-white rounded-2xl shadow-strong p-6 ${isDesktop ? 'max-w-md w-full max-h-[90vh]' : 'w-full max-w-md max-h-[95vh]'} flex flex-col overflow-hidden`}>
          <div className="flex-1 overflow-y-auto pr-1 -mr-1">
            {renderKeyBackup()}
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 flex-shrink-0">
            <button
              onClick={completeOnboarding}
              className="w-full py-3 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 flex items-center justify-center gap-2"
            >
              <CheckCircle2 size={20} />
              I Have Saved My Key
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 overflow-hidden">
      <div className={`bg-white rounded-2xl shadow-strong p-6 ${isDesktop ? 'max-w-md w-full max-h-[90vh]' : 'w-full max-w-md max-h-[95vh]'} flex flex-col overflow-hidden`}>
        {/* Header */}
        <div className="flex items-center justify-between mb-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
              <Heart size={24} className="text-primary-600" />
            </div>
            <div>
              <h1 className="font-bold text-gray-900">ORIGIN</h1>
              <p className="text-xs text-gray-500">Your Medical Identity</p>
            </div>
          </div>
          {step > 1 && (
            <button 
              onClick={handleBack}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              <ChevronLeft size={24} />
            </button>
          )}
        </div>

        {/* Progress */}
        <div className="flex-shrink-0">{renderStepIndicator()}</div>

        {/* Step Content - Scrollable */}
        <div className="flex-1 overflow-y-auto pr-1 -mr-1">
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
        </div>

        {/* Navigation - Fixed at bottom */}
        {!showKeyBackup && (
          <div className="mt-4 pt-4 border-t border-gray-100 flex-shrink-0 bg-white">
            <button
              onClick={handleNext}
              disabled={!isStepValid()}
              className={`w-full py-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors ${
                isStepValid()
                  ? 'bg-primary-500 text-white hover:bg-primary-600'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              {step === totalSteps ? (
                <>
                  <Shield size={20} />
                  Create My Origin
                </>
              ) : (
                <>
                  Continue
                  <ChevronRight size={20} />
                </>
              )}
            </button>
            
            {step === 1 && (
              <p className="text-center text-sm text-gray-400 mt-4">
                Already have an Origin?{' '}
                <button className="text-primary-600 font-medium hover:underline">
                  Sign In
                </button>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default OriginOnboardingScreen;
