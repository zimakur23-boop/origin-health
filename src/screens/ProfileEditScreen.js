import React, { useState, useRef } from 'react';
import { 
  ChevronLeft, 
  Camera,
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Shield,
  CreditCard,
  CheckCircle2,
  Save,
  X,
  Upload,
  AlertTriangle,
  ChevronRight,
  Lock,
  Plus
} from 'lucide-react';
import { patientData } from '../data/store';

const ProfileEditScreen = ({ isDesktop, onBack, onSave }) => {
  const [profile, setProfile] = useState(patientData.profile);
  const [activeSection, setActiveSection] = useState('personal');
  const [profileImage, setProfileImage] = useState(null);
  const [showImageModal, setShowImageModal] = useState(false);
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const fileInputRef = useRef(null);

  const sections = [
    { id: 'personal', label: 'Personal Info', icon: User },
    { id: 'contact', label: 'Contact', icon: Phone },
    { id: 'medical', label: 'Medical Details', icon: Shield },
    { id: 'insurance', label: 'Insurance', icon: CreditCard },
    { id: 'security', label: 'Security', icon: Lock }
  ];

  const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];

  const handleInputChange = (field, value) => {
    setProfile(prev => ({ ...prev, [field]: value }));
    setUnsavedChanges(true);
  };

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setProfileImage(e.target.result);
        setUnsavedChanges(true);
        setShowImageModal(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    // In a real app, this would save to backend
    alert('Profile updated successfully!');
    setUnsavedChanges(false);
    if (onSave) onSave(profile);
  };

  const ImageUploadModal = () => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">Update Profile Photo</h3>
          <button 
            onClick={() => setShowImageModal(false)}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <X size={20} />
          </button>
        </div>
        
        <div className="space-y-3">
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center gap-3 p-4 border-2 border-dashed border-gray-300 rounded-xl hover:border-primary-500 hover:bg-primary-50 transition-colors"
          >
            <Upload size={24} className="text-primary-600" />
            <div className="text-left">
              <p className="font-medium text-gray-900">Upload Photo</p>
              <p className="text-sm text-gray-500">JPG, PNG up to 5MB</p>
            </div>
          </button>
          
          <button 
            onClick={() => {
              setProfileImage(null);
              setUnsavedChanges(true);
              setShowImageModal(false);
            }}
            className="w-full flex items-center gap-3 p-4 border-2 border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
          >
            <User size={24} className="text-gray-600" />
            <p className="font-medium text-gray-900">Use Default Avatar</p>
          </button>
        </div>
        
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleImageUpload}
          accept="image/*"
          className="hidden"
        />
      </div>
    </div>
  );

  const renderPersonalSection = () => (
    <div className="space-y-6">
      {/* Profile Photo */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <div className={`w-24 h-24 rounded-full overflow-hidden ${profileImage ? '' : 'bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center'}`}>
            {profileImage ? (
              <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <span className="text-4xl">👤</span>
            )}
          </div>
          <button 
            onClick={() => setShowImageModal(true)}
            className="absolute bottom-0 right-0 w-8 h-8 bg-primary-500 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-primary-600"
          >
            <Camera size={16} />
          </button>
        </div>
        <div>
          <h3 className="font-semibold text-gray-900">Profile Photo</h3>
          <p className="text-sm text-gray-500">Upload a clear photo of yourself</p>
        </div>
      </div>

      {/* Name Fields */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            First Name
          </label>
          <input
            type="text"
            value={profile.firstName}
            onChange={(e) => handleInputChange('firstName', e.target.value)}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Last Name
          </label>
          <input
            type="text"
            value={profile.lastName}
            onChange={(e) => handleInputChange('lastName', e.target.value)}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {/* Health ID (Read-only) */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Health ID
        </label>
        <div className="flex items-center gap-2">
          <div className="flex-1 px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-600 font-mono">
            {profile.healthId}
          </div>
          <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">
            Verified
          </span>
        </div>
        <p className="text-xs text-gray-500 mt-1">
          Your Health ID is permanent and cannot be changed
        </p>
      </div>

      {/* Date of Birth */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Date of Birth
        </label>
        <div className="relative">
          <Calendar size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="date"
            value={profile.dateOfBirth}
            onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {/* Gender */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Gender
        </label>
        <div className="flex gap-3">
          {['Male', 'Female', 'Other'].map(gender => (
            <button
              key={gender}
              onClick={() => handleInputChange('gender', gender.toLowerCase())}
              className={`flex-1 py-3 border-2 rounded-xl font-medium transition-colors ${
                profile.gender === gender.toLowerCase()
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-200 text-gray-700 hover:border-primary-300'
              }`}
            >
              {gender}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const renderContactSection = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Phone Number
        </label>
        <div className="relative">
          <Phone size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="tel"
            value={profile.phone}
            onChange={(e) => handleInputChange('phone', e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="+254 712 345 678"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Email Address
        </label>
        <div className="relative">
          <Mail size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="email"
            value={profile.email}
            onChange={(e) => handleInputChange('email', e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="brian.otieno@email.com"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Address
        </label>
        <div className="relative">
          <MapPin size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={profile.address}
            onChange={(e) => handleInputChange('address', e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="Enter your address"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Emergency Contact
        </label>
        <div className="space-y-3">
          <input
            type="text"
            value={profile.emergencyContact?.name || ''}
            onChange={(e) => handleInputChange('emergencyContact', { 
              ...profile.emergencyContact, 
              name: e.target.value 
            })}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="Contact Name"
          />
          <input
            type="tel"
            value={profile.emergencyContact?.phone || ''}
            onChange={(e) => handleInputChange('emergencyContact', { 
              ...profile.emergencyContact, 
              phone: e.target.value 
            })}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="Contact Phone Number"
          />
          <select
            value={profile.emergencyContact?.relationship || ''}
            onChange={(e) => handleInputChange('emergencyContact', { 
              ...profile.emergencyContact, 
              relationship: e.target.value 
            })}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">Relationship</option>
            <option value="spouse">Spouse</option>
            <option value="parent">Parent</option>
            <option value="child">Child</option>
            <option value="sibling">Sibling</option>
            <option value="friend">Friend</option>
            <option value="other">Other</option>
          </select>
        </div>
      </div>
    </div>
  );

  const renderMedicalSection = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Blood Type
        </label>
        <div className="flex gap-2 flex-wrap">
          {bloodTypes.map(type => (
            <button
              key={type}
              onClick={() => handleInputChange('bloodType', type)}
              className={`px-4 py-2 border-2 rounded-lg font-medium transition-colors ${
                profile.bloodType === type
                  ? 'border-red-500 bg-red-50 text-red-700'
                  : 'border-gray-200 text-gray-700 hover:border-red-300'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Height (cm)
        </label>
        <input
          type="number"
          value={profile.height || ''}
          onChange={(e) => handleInputChange('height', e.target.value)}
          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
          placeholder="e.g., 175"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Weight (kg)
        </label>
        <input
          type="number"
          value={profile.weight || ''}
          onChange={(e) => handleInputChange('weight', e.target.value)}
          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
          placeholder="e.g., 70"
        />
      </div>

      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
        <div className="flex items-start gap-3">
          <AlertTriangle size={20} className="text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-amber-800">Important</p>
            <p className="text-sm text-amber-700 mt-1">
              Medical conditions, allergies, and medications should be updated by your healthcare provider to ensure accuracy.
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderInsuranceSection = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Primary Insurance Provider
        </label>
        <div className="relative">
          <Shield size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <select
            value={profile.insurance?.provider || ''}
            onChange={(e) => handleInputChange('insurance', { 
              ...profile.insurance, 
              provider: e.target.value 
            })}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none bg-white"
          >
            <option value="">Select Provider</option>
            <option value="nhif">NHIF (National Hospital Insurance Fund)</option>
            <option value="jubilee">Jubilee Insurance</option>
            <option value="apa">APA Insurance</option>
            <option value="madison">Madison Insurance</option>
            <option value="uap">UAP Old Mutual</option>
            <option value="cic">CIC Insurance</option>
            <option value="other">Other</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Member/Policy Number
        </label>
        <input
          type="text"
          value={profile.insurance?.memberNumber || ''}
          onChange={(e) => handleInputChange('insurance', { 
            ...profile.insurance, 
            memberNumber: e.target.value 
          })}
          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
          placeholder="e.g., NHIF-123456789"
        />
      </div>

      <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
        <div className="flex items-start gap-3">
          <CheckCircle2 size={20} className="text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-blue-800">Insurance Verified</p>
            <p className="text-sm text-blue-700 mt-1">
              Your insurance is active and linked to your AfyaVault account. Claims are processed automatically.
            </p>
          </div>
        </div>
      </div>

      <button className="w-full flex items-center justify-between p-4 border-2 border-dashed border-gray-300 rounded-xl hover:border-primary-500 hover:bg-primary-50 transition-colors">
        <div className="flex items-center gap-3">
          <Plus size={20} className="text-primary-600" />
          <span className="font-medium text-gray-900">Add Secondary Insurance</span>
        </div>
        <ChevronRight size={20} className="text-gray-400" />
      </button>
    </div>
  );

  const renderSecuritySection = () => (
    <div className="space-y-6">
      <div className="p-4 bg-gray-50 rounded-xl">
        <h3 className="font-semibold text-gray-900 mb-4">Change Password</h3>
        <div className="space-y-3">
          <input
            type="password"
            placeholder="Current Password"
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <input
            type="password"
            placeholder="New Password"
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <input
            type="password"
            placeholder="Confirm New Password"
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <button className="w-full py-3 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600">
            Update Password
          </button>
        </div>
      </div>

      <div className="p-4 bg-gray-50 rounded-xl">
        <h3 className="font-semibold text-gray-900 mb-4">Two-Factor Authentication</h3>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">Add an extra layer of security</p>
            <p className="text-xs text-gray-400 mt-1">Currently disabled</p>
          </div>
          <button className="px-4 py-2 border-2 border-primary-500 text-primary-600 rounded-xl hover:bg-primary-50 font-medium">
            Enable
          </button>
        </div>
      </div>

      <div className="p-4 bg-gray-50 rounded-xl">
        <h3 className="font-semibold text-gray-900 mb-4">Login History</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <div>
              <p className="font-medium text-gray-900">Nairobi, Kenya</p>
              <p className="text-gray-500">Chrome on Windows</p>
            </div>
            <span className="text-emerald-600 font-medium">Active now</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <div>
              <p className="font-medium text-gray-900">Nairobi, Kenya</p>
              <p className="text-gray-500">Safari on iPhone</p>
            </div>
            <span className="text-gray-500">2 days ago</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeSection) {
      case 'personal': return renderPersonalSection();
      case 'contact': return renderContactSection();
      case 'medical': return renderMedicalSection();
      case 'insurance': return renderInsuranceSection();
      case 'security': return renderSecuritySection();
      default: return renderPersonalSection();
    }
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
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Edit Profile</h1>
              <p className="text-gray-500">Update your personal information</p>
            </div>
          </div>
          <button 
            onClick={handleSave}
            disabled={!unsavedChanges}
            className="flex items-center gap-2 px-6 py-3 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save size={20} />
            Save Changes
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex gap-1 mt-6 border-b border-gray-200 overflow-x-auto">
          {sections.map(section => {
            const Icon = section.icon;
            return (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeSection === section.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Icon size={18} />
                {section.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
            {renderContent()}
          </div>
        </div>
      </div>

      {showImageModal && <ImageUploadModal />}
    </div>
  );
};

export default ProfileEditScreen;
