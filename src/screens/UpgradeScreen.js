/**
 * Upgrade Screen - Patient Subscription Tiers
 * Origin Plus & Origin Pro MRR funnel
 * Patient-first B2C revenue model
 */

import React, { useState } from 'react';
import { 
  ChevronLeft, 
  Check, 
  Star, 
  Zap, 
  Shield, 
  Users, 
  Activity,
  CreditCard,
  Lock
} from 'lucide-react';

const TIERS = [
  {
    id: 'free',
    name: 'Origin Free',
    price: 0,
    priceLabel: 'Free',
    period: '',
    description: 'Get started with your health journey',
    icon: Shield,
    color: 'gray',
    features: [
      'Connect 1 hospital',
      'View basic health records',
      'Emergency health ID',
      'Mobile access',
      'Community support'
    ],
    cta: 'Current Plan',
    popular: false
  },
  {
    id: 'plus',
    name: 'Origin Plus',
    price: 9.99,
    priceLabel: '$9.99',
    period: '/month',
    description: 'Complete health unification for you',
    icon: Star,
    color: 'primary',
    features: [
      'Connect unlimited hospitals',
      'Family sharing (up to 4 members)',
      'AI health insights & reports',
      'Priority customer support',
      'Advanced health analytics',
      'Print tracking for all payments',
      'Cross-device sync',
      '7-year health history'
    ],
    cta: 'Upgrade to Plus',
    popular: true
  },
  {
    id: 'pro',
    name: 'Origin Pro',
    price: 19.99,
    priceLabel: '$19.99',
    period: '/month',
    description: 'AI-powered health predictions & care',
    icon: Zap,
    color: 'emerald',
    features: [
      'Everything in Plus, plus:',
      'AI health risk predictions',
      'Personalized wellness plans',
      '24/7 health chat support',
      'Medication AI interactions',
      'Lab result AI analysis',
      'Family health insights',
      'Unlimited health history',
      'Dedicated success manager'
    ],
    cta: 'Go Pro',
    popular: false
  }
];

const UpgradeScreen = ({ isDesktop, onBack, currentTier = 'free', onUpgrade }) => {
  const [selectedTier, setSelectedTier] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [processing, setProcessing] = useState(false);

  const handleUpgrade = (tier) => {
    if (tier.id === 'free') return;
    setSelectedTier(tier);
    setShowPayment(true);
  };

  const processPayment = () => {
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      setShowPayment(false);
      if (onUpgrade) onUpgrade(selectedTier.id);
      alert(`Successfully upgraded to ${selectedTier.name}!`);
    }, 2000);
  };

  const calculateSavings = () => {
    // Compare to typical healthcare costs
    const hospitalVisitCost = 50; // Average per visit without unified records
    const annualVisits = 6;
    const currentAnnualCost = hospitalVisitCost * annualVisits;
    const originAnnualCost = selectedTier ? selectedTier.price * 12 : 0;
    return {
      current: currentAnnualCost,
      withOrigin: originAnnualCost,
      savings: currentAnnualCost - originAnnualCost
    };
  };

  if (showPayment && selectedTier) {
    const savings = calculateSavings();
    return (
      <div className="min-h-full bg-gray-50">
        {/* Header */}
        <div className={`bg-white border-b border-gray-200 ${isDesktop ? 'px-8 py-6' : 'px-4 py-4'}`}>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowPayment(false)}
              className="p-2 hover:bg-gray-100 rounded-xl"
            >
              <ChevronLeft size={24} />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Complete Upgrade</h1>
              <p className="text-gray-500">{selectedTier.name} - Secure payment</p>
            </div>
          </div>
        </div>

        <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
          <div className="max-w-md mx-auto">
            {/* ROI Card */}
            <div className="bg-emerald-50 rounded-2xl p-6 mb-6 border border-emerald-100">
              <div className="flex items-center gap-2 mb-4">
                <Activity size={20} className="text-emerald-600" />
                <h3 className="font-semibold text-emerald-900">Your Health ROI</h3>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Current annual healthcare waste:</span>
                  <span className="font-medium">${savings.current}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Origin {selectedTier.name} annual cost:</span>
                  <span className="font-medium text-emerald-600">${savings.withOrigin}</span>
                </div>
                <div className="border-t border-emerald-200 pt-2">
                  <div className="flex justify-between">
                    <span className="font-semibold text-emerald-900">Annual Savings:</span>
                    <span className="font-bold text-emerald-700">${savings.savings}</span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-emerald-600 mt-3">
                Based on avoiding duplicate tests & faster diagnoses with unified records
              </p>
            </div>

            {/* Payment Form */}
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <CreditCard size={20} className="text-primary-600" />
                Payment Details
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Card Number
                  </label>
                  <div className="relative">
                    <CreditCard size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="4242 4242 4242 4242"
                      className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Expiry
                    </label>
                    <input
                      type="text"
                      placeholder="MM/YY"
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      CVC
                    </label>
                    <div className="relative">
                      <Lock size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        placeholder="123"
                        className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="flex justify-between mb-2">
                    <span className="text-gray-600">{selectedTier.name}</span>
                    <span className="font-medium">{selectedTier.priceLabel}{selectedTier.period}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-lg">
                    <span>Total today</span>
                    <span>{selectedTier.priceLabel}</span>
                  </div>
                </div>

                <button
                  onClick={processPayment}
                  disabled={processing}
                  className="w-full py-4 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {processing ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Zap size={20} />
                      Upgrade Now - {selectedTier.priceLabel}
                    </>
                  )}
                </button>

                <p className="text-center text-sm text-gray-500 flex items-center justify-center gap-2">
                  <Shield size={16} />
                  Secure payment. Cancel anytime.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Upgrade Your Health</h1>
            <p className="text-gray-500">Join 10,000+ Kenyans managing their health smarter</p>
          </div>
        </div>
      </div>

      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-5xl mx-auto">
          {/* Trust Badges */}
          <div className="flex flex-wrap items-center justify-center gap-6 mb-8 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <Shield size={16} className="text-emerald-500" />
              <span>Kenya SHA Approved</span>
            </div>
            <div className="flex items-center gap-2">
              <Lock size={16} className="text-emerald-500" />
              <span>HIPAA Compliant</span>
            </div>
            <div className="flex items-center gap-2">
              <Users size={16} className="text-emerald-500" />
              <span>10,000+ Active Users</span>
            </div>
          </div>

          {/* Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TIERS.map((tier) => {
              const Icon = tier.icon;
              const isCurrent = currentTier === tier.id;
              
              return (
                <div 
                  key={tier.id}
                  className={`bg-white rounded-2xl p-6 shadow-soft border-2 transition-all ${
                    tier.popular 
                      ? 'border-primary-500 ring-4 ring-primary-100 scale-105' 
                      : 'border-gray-100 hover:border-gray-200'
                  } ${isCurrent ? 'opacity-75' : ''}`}
                >
                  {tier.popular && (
                    <div className="bg-primary-500 text-white text-xs font-bold px-3 py-1 rounded-full inline-block mb-4">
                      MOST POPULAR
                    </div>
                  )}
                  
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${
                    tier.color === 'primary' ? 'bg-primary-100' :
                    tier.color === 'emerald' ? 'bg-emerald-100' :
                    'bg-gray-100'
                  }`}>
                    <Icon size={24} className={
                      tier.color === 'primary' ? 'text-primary-600' :
                      tier.color === 'emerald' ? 'text-emerald-600' :
                      'text-gray-600'
                    } />
                  </div>

                  <h3 className="text-xl font-bold text-gray-900 mb-1">{tier.name}</h3>
                  <p className="text-gray-500 text-sm mb-4">{tier.description}</p>

                  <div className="mb-6">
                    <span className="text-3xl font-bold text-gray-900">{tier.priceLabel}</span>
                    <span className="text-gray-500">{tier.period}</span>
                  </div>

                  <ul className="space-y-3 mb-6">
                    {tier.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-3 text-sm">
                        <Check size={16} className={`mt-0.5 flex-shrink-0 ${
                          tier.color === 'primary' ? 'text-primary-500' :
                          tier.color === 'emerald' ? 'text-emerald-500' :
                          'text-gray-400'
                        }`} />
                        <span className="text-gray-600">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    onClick={() => handleUpgrade(tier)}
                    disabled={isCurrent}
                    className={`w-full py-3 rounded-xl font-semibold transition-colors ${
                      isCurrent 
                        ? 'bg-gray-100 text-gray-400 cursor-default'
                        : tier.popular
                          ? 'bg-primary-500 text-white hover:bg-primary-600'
                          : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                    }`}
                  >
                    {isCurrent ? 'Current Plan' : tier.cta}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Social Proof */}
          <div className="mt-12 bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
            <div className="text-center mb-6">
              <h3 className="font-semibold text-gray-900">Trusted by Kenyan Families</h3>
              <p className="text-gray-500 text-sm">See how others are saving with Origin</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-sm text-gray-600 mb-3">
                  "Origin Plus saved me KES 15,000 in duplicate lab tests last year. Now all my doctors see my history instantly."
                </p>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center text-sm font-bold text-primary-600">
                    SN
                  </div>
                  <div>
                    <p className="text-sm font-medium">Sarah N.</p>
                    <p className="text-xs text-gray-500">Origin Plus - 8 months</p>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-sm text-gray-600 mb-3">
                  "The AI predicted my blood sugar spike pattern. My doctor was impressed. Worth every shilling."
                </p>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center text-sm font-bold text-emerald-600">
                    JK
                  </div>
                  <div>
                    <p className="text-sm font-medium">James K.</p>
                    <p className="text-xs text-gray-500">Origin Pro - 1 year</p>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-sm text-gray-600 mb-3">
                  "Managing my parents' health records + mine in one app. The family sharing is a game-changer."
                </p>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center text-sm font-bold text-amber-600">
                    WM
                  </div>
                  <div>
                    <p className="text-sm font-medium">Wanjiku M.</p>
                    <p className="text-xs text-gray-500">Origin Plus - 6 months</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* FAQ */}
          <div className="mt-8 text-center">
            <p className="text-sm text-gray-500">
              Questions? Contact us at <a href="mailto:billing@origin.health" className="text-primary-600 hover:underline">billing@origin.health</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpgradeScreen;
