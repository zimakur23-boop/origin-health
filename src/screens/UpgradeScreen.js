/**
 * Origin Plan Screen - WhatsApp Model
 * FREE for all patients forever
 * Revenue from Hospitals (B2B), not patients
 */

import React from 'react';
import { 
  ChevronLeft, 
  Check, 
  Shield, 
  Users, 
  Heart,
  Building2,
  MessageCircle,
  Zap,
  Globe,
  Lock,
  Gift
} from 'lucide-react';

const PATIENT_FEATURES = [
  'Connect unlimited hospitals',
  'View all health records',
  'Emergency health ID',
  'Family sharing (up to 6 members)',
  'AI health insights',
  'Print tracking for payments',
  'Cross-device sync',
  'Lifetime health history',
  'Community support',
  'Regular feature updates'
];

const UpgradeScreen = ({ isDesktop, onBack }) => {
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
            <h1 className="text-2xl font-bold text-gray-900">Your Origin Plan</h1>
            <p className="text-gray-500">Free for everyone, forever</p>
          </div>
        </div>
      </div>

      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-5xl mx-auto space-y-8">
          
          {/* Hero - Universal Mission */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-3xl p-8 text-white text-center">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Gift size={40} />
            </div>
            <h2 className="text-3xl font-bold mb-4">Your Health, Connected</h2>
            <p className="text-lg text-white/90 max-w-2xl mx-auto mb-6">
              One Patient. One Record. Every Hospital.<br />
              Just like WhatsApp, we believe everyone deserves access to their health data.
            </p>
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 rounded-full text-sm">
              <Shield size={16} />
              <span>Free. Forever. For Everyone.</span>
            </div>
          </div>

          {/* What's Included */}
          <div className="bg-white rounded-3xl p-8 shadow-soft border border-gray-100">
            <div className="text-center mb-8">
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Everything Included</h3>
              <p className="text-gray-500">All features, free for every Kenyan</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PATIENT_FEATURES.map((feature, idx) => (
                <div key={idx} className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
                  <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Check size={16} className="text-emerald-600" />
                  </div>
                  <span className="text-gray-700">{feature}</span>
                </div>
              ))}
            </div>
          </div>

          {/* How We Make Money */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mb-4">
                <Building2 size={24} className="text-blue-600" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2">Hospitals Pay</h3>
              <p className="text-sm text-gray-500">
                Healthcare providers pay to integrate with ORIGIN and reach patients digitally
              </p>
            </div>
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mb-4">
                <Zap size={24} className="text-purple-600" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2">Premium APIs</h3>
              <p className="text-sm text-gray-500">
                Enterprise features for insurance companies and large hospital chains
              </p>
            </div>
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center mb-4">
                <Globe size={24} className="text-amber-600" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2">Transaction Fees</h3>
              <p className="text-sm text-gray-500">
                Small fee on payments processed through ORIGIN (like M-Pesa)
              </p>
            </div>
          </div>

          {/* Why Free? */}
          <div className="bg-white rounded-3xl p-8 shadow-soft border border-gray-100">
            <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">Why is ORIGIN Free?</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Heart size={20} className="text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Health is a Right</h4>
                    <p className="text-sm text-gray-500">Everyone deserves access to their medical history, regardless of income</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Users size={20} className="text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Network Effect</h4>
                    <p className="text-sm text-gray-500">More free users = more value for hospitals = more revenue for ORIGIN</p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Lock size={20} className="text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">No Data Selling</h4>
                    <p className="text-sm text-gray-500">We never sell patient data. Our business model doesn't require it.</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <MessageCircle size={20} className="text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">WhatsApp Model</h4>
                    <p className="text-sm text-gray-500">Free for users, revenue from business tools. Proven at $1.5B+ scale.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* For Hospitals CTA */}
          <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-3xl p-8 text-white">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <h3 className="text-2xl font-bold mb-2">Are You a Hospital?</h3>
                <p className="text-white/90">
                  Join 50+ healthcare providers on ORIGIN. Reach patients digitally, reduce administrative costs, improve care.
                </p>
              </div>
              <button className="px-8 py-4 bg-white text-primary-600 font-bold rounded-2xl hover:bg-gray-100 whitespace-nowrap">
                Partner With Us
              </button>
            </div>
          </div>

          {/* Trust Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
              <p className="text-3xl font-bold text-emerald-600">50+</p>
              <p className="text-sm text-gray-500">Partner Hospitals</p>
            </div>
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
              <p className="text-3xl font-bold text-emerald-600">10K+</p>
              <p className="text-sm text-gray-500">Active Users</p>
            </div>
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
              <p className="text-3xl font-bold text-emerald-600">KES 0</p>
              <p className="text-sm text-gray-500">Cost to Patients</p>
            </div>
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
              <p className="text-3xl font-bold text-emerald-600">SHA</p>
              <p className="text-sm text-gray-500">Approved Platform</p>
            </div>
          </div>

          {/* Bottom Note */}
          <div className="text-center text-sm text-gray-500">
            <p>Questions? Email us at <a href="mailto:hello@origin.health" className="text-primary-600 hover:underline">hello@origin.health</a></p>
            <p className="mt-2">© 2024 ORIGIN Health. Free forever for patients.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpgradeScreen;
