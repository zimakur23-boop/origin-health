import React, { useState } from 'react';
import { 
  ChevronLeft, 
  Users, 
  Shield, 
  Clock,
  CheckCircle2,
  X,
  CreditCard,
  AlertTriangle,
  Heart,
  User,
  Baby,
  ArrowRight
} from 'lucide-react';
import { ACCOUNT_TIERS, canAddFamilyMember } from '../utils/familySystem';

/**
 * ORIGIN Tier Upgrade Screen
 * Family plan activation and member management
 */

const OriginUpgradeScreen = ({ currentIdentity, isDesktop, onBack, onComplete }) => {
  const [step, setStep] = useState('select'); // 'select', 'payment', 'add-member', 'complete'
  const [selectedTier, setSelectedTier] = useState('FAMILY');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('mpesa');
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMember, setNewMember] = useState({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    relationship: 'child',
    bloodGroup: ''
  });

  const handleUpgrade = async () => {
    setIsProcessing(true);
    
    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Update identity tier
    const updatedIdentity = {
      ...currentIdentity,
      tier: selectedTier,
      upgradedAt: new Date().toISOString()
    };
    
    localStorage.setItem('origin_identity', JSON.stringify(updatedIdentity));
    
    setIsProcessing(false);
    setStep('complete');
  };

  const handleAddMember = async () => {
    if (!newMember.firstName || !newMember.lastName) return;
    
    // In production: call familySystem.addFamilyMember
    const member = {
      id: `member_${Date.now()}`,
      ...newMember,
      addedAt: new Date().toISOString()
    };
    
    const updatedIdentity = {
      ...currentIdentity,
      members: [...(currentIdentity.members || []), member]
    };
    
    localStorage.setItem('origin_identity', JSON.stringify(updatedIdentity));
    
    setNewMember({
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      relationship: 'child',
      bloodGroup: ''
    });
    
    setShowAddMember(false);
  };

  const renderTierSelection = () => (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Shield size={40} className="text-primary-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Upgrade Your Origin</h2>
        <p className="text-gray-500 mt-2">Protect your family's health journey</p>
      </div>

      {/* Individual Tier */}
      <div 
        onClick={() => setSelectedTier('INDIVIDUAL')}
        className={`p-6 rounded-xl border-2 cursor-pointer transition-all ${
          selectedTier === 'INDIVIDUAL' 
            ? 'border-primary-500 bg-primary-50' 
            : 'border-gray-200 hover:border-gray-300'
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center">
              <User size={24} className="text-gray-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Individual</h3>
              <p className="text-sm text-gray-500">Just for you</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-gray-900">Free</p>
            <p className="text-sm text-gray-500">Forever</p>
          </div>
        </div>
        <ul className="space-y-2">
          {ACCOUNT_TIERS.INDIVIDUAL.features.map((feature, idx) => (
            <li key={idx} className="flex items-center gap-2 text-sm text-gray-600">
              <CheckCircle2 size={16} className="text-green-500" />
              {feature.replace('_', ' ')}
            </li>
          ))}
        </ul>
      </div>

      {/* Family Tier */}
      <div 
        onClick={() => setSelectedTier('FAMILY')}
        className={`p-6 rounded-xl border-2 cursor-pointer transition-all ${
          selectedTier === 'FAMILY' 
            ? 'border-primary-500 bg-primary-50' 
            : 'border-gray-200 hover:border-gray-300'
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
              <Users size={24} className="text-primary-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Family</h3>
              <p className="text-sm text-gray-500">Up to 4 members</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-primary-600">$9.99</p>
            <p className="text-sm text-gray-500">/month</p>
          </div>
        </div>
        
        <div className="mb-4">
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-medium">
            <AlertTriangle size={12} />
            Most Popular
          </span>
        </div>
        
        <ul className="space-y-2">
          {ACCOUNT_TIERS.FAMILY.features.slice(0, 6).map((feature, idx) => (
            <li key={idx} className="flex items-center gap-2 text-sm text-gray-600">
              <CheckCircle2 size={16} className="text-green-500" />
              {feature.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </li>
          ))}
          <li className="text-sm text-primary-600 font-medium">
            + {ACCOUNT_TIERS.FAMILY.features.length - 6} more features
          </li>
        </ul>
      </div>

      <button
        onClick={() => selectedTier === 'FAMILY' ? setStep('payment') : onComplete?.()}
        className="w-full py-4 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 flex items-center justify-center gap-2"
      >
        {selectedTier === 'FAMILY' ? (
          <>
            Continue to Payment
            <ArrowRight size={20} />
          </>
        ) : (
          'Keep Free Plan'
        )}
      </button>
    </div>
  );

  const renderPayment = () => (
    <div className="space-y-6">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={() => setStep('select')} className="p-2 hover:bg-gray-100 rounded-lg">
          <ChevronLeft size={24} />
        </button>
        <h2 className="text-xl font-bold text-gray-900">Payment</h2>
      </div>

      <div className="bg-primary-50 rounded-xl p-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">Family Plan</p>
            <p className="text-2xl font-bold text-primary-600">$9.99<span className="text-sm font-normal text-gray-500">/month</span></p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Billed monthly</p>
            <p className="text-xs text-gray-400">Cancel anytime</p>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          Select Payment Method
        </label>
        <div className="space-y-3">
          <button
            onClick={() => setPaymentMethod('mpesa')}
            className={`w-full p-4 rounded-xl border-2 flex items-center gap-3 transition-colors ${
              paymentMethod === 'mpesa' 
                ? 'border-primary-500 bg-primary-50' 
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <span className="text-green-600 font-bold text-xs">M-Pesa</span>
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium text-gray-900">M-Pesa</p>
              <p className="text-sm text-gray-500">Pay with mobile money</p>
            </div>
            {paymentMethod === 'mpesa' && <CheckCircle2 size={20} className="text-primary-600" />}
          </button>

          <button
            onClick={() => setPaymentMethod('card')}
            className={`w-full p-4 rounded-xl border-2 flex items-center gap-3 transition-colors ${
              paymentMethod === 'card' 
                ? 'border-primary-500 bg-primary-50' 
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <CreditCard size={20} className="text-blue-600" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium text-gray-900">Credit/Debit Card</p>
              <p className="text-sm text-gray-500">Visa, Mastercard, etc.</p>
            </div>
            {paymentMethod === 'card' && <CheckCircle2 size={20} className="text-primary-600" />}
          </button>

          <button
            onClick={() => setPaymentMethod('paypal')}
            className={`w-full p-4 rounded-xl border-2 flex items-center gap-3 transition-colors ${
              paymentMethod === 'paypal' 
                ? 'border-primary-500 bg-primary-50' 
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <span className="text-blue-600 font-bold text-xs">Pay</span>
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium text-gray-900">PayPal</p>
              <p className="text-sm text-gray-500">Pay with your PayPal account</p>
            </div>
            {paymentMethod === 'paypal' && <CheckCircle2 size={20} className="text-primary-600" />}
          </button>
        </div>
      </div>

      <div className="bg-gray-50 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <Shield size={18} className="text-gray-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-gray-600">
            Your payment is secure. We never store your card details.
          </p>
        </div>
      </div>

      <button
        onClick={handleUpgrade}
        disabled={isProcessing}
        className="w-full py-4 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 disabled:bg-gray-300 flex items-center justify-center gap-2"
      >
        {isProcessing ? (
          <>
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <CreditCard size={20} />
            Pay $9.99
          </>
        )}
      </button>
    </div>
  );

  const renderComplete = () => (
    <div className="text-center space-y-6">
      <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto">
        <CheckCircle2 size={48} className="text-green-600" />
      </div>
      
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Welcome to Origin Family</h2>
        <p className="text-gray-500 mt-2">
          You can now add up to 3 family members
        </p>
      </div>

      <div className="bg-primary-50 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-gray-600">Family slots</span>
          <span className="text-sm font-medium text-gray-900">0 / 3 used</span>
        </div>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div className="h-full w-0 bg-primary-500 rounded-full" />
        </div>
      </div>

      <button
        onClick={() => setShowAddMember(true)}
        className="w-full py-4 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 flex items-center justify-center gap-2"
      >
        <Users size={20} />
        Add Family Member
      </button>

      <button
        onClick={() => onComplete?.()}
        className="w-full py-3 text-gray-600 font-medium hover:text-gray-900"
      >
        Skip for now
      </button>

      {/* Add Member Modal */}
      {showAddMember && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Add Family Member</h3>
              <button 
                onClick={() => setShowAddMember(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Relationship</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'child', icon: Baby, label: 'Child' },
                    { id: 'spouse', icon: Heart, label: 'Spouse' },
                    { id: 'parent', icon: User, label: 'Parent' }
                  ].map(({ id, icon: Icon, label }) => (
                    <button
                      key={id}
                      onClick={() => setNewMember({ ...newMember, relationship: id })}
                      className={`p-3 rounded-xl border-2 flex flex-col items-center gap-1 transition-colors ${
                        newMember.relationship === id
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <Icon size={20} className={newMember.relationship === id ? 'text-primary-600' : 'text-gray-400'} />
                      <span className={`text-xs ${newMember.relationship === id ? 'text-primary-600 font-medium' : 'text-gray-600'}`}>
                        {label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
                <input
                  type="text"
                  value={newMember.firstName}
                  onChange={(e) => setNewMember({ ...newMember, firstName: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="Enter name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                <input
                  type="text"
                  value={newMember.lastName}
                  onChange={(e) => setNewMember({ ...newMember, lastName: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="Enter name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth</label>
                <input
                  type="date"
                  value={newMember.dateOfBirth}
                  onChange={(e) => setNewMember({ ...newMember, dateOfBirth: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <button
                onClick={handleAddMember}
                disabled={!newMember.firstName || !newMember.lastName}
                className="w-full py-3 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 disabled:bg-gray-300"
              >
                Add Member
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className={`bg-white rounded-2xl shadow-strong p-8 ${isDesktop ? 'max-w-md w-full' : 'w-full max-w-md'}`}>
        {step === 'select' && renderTierSelection()}
        {step === 'payment' && renderPayment()}
        {step === 'complete' && renderComplete()}
      </div>
    </div>
  );
};

export default OriginUpgradeScreen;
