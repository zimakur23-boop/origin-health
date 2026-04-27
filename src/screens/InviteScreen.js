/**
 * Invite & Referral Screen
 * Viral growth engine for patient-first strategy
 * Invite friends, earn credits, reduce your subscription cost
 */

import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  Gift, 
  Users, 
  Share2, 
  Copy,
  Check,
  MessageCircle,
  Trophy,
  Heart,
  TrendingUp
} from 'lucide-react';

const InviteScreen = ({ isDesktop, onBack, currentUser }) => {
  const [referralCode, setReferralCode] = useState('');
  const [referralLink, setReferralLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [invitees, setInvitees] = useState([]);
  const [stats, setStats] = useState({
    totalInvited: 0,
    successful: 0,
    creditsEarned: 0,
    subscriptionDiscount: 0
  });

  useEffect(() => {
    // Generate referral code based on user ID
    const code = currentUser?.healthId?.replace(/[^A-Z0-9]/g, '').slice(-8) || 'ORIGIN' + Math.random().toString(36).substr(2, 6).toUpperCase();
    setReferralCode(code);
    setReferralLink(`https://origin.health/join/${code}`);
    
    // Load from localStorage
    const stored = localStorage.getItem('origin_referrals');
    if (stored) {
      const data = JSON.parse(stored);
      setInvitees(data.invitees || []);
      setStats(data.stats || { totalInvited: 0, successful: 0, creditsEarned: 0, subscriptionDiscount: 0 });
    }
  }, [currentUser]);

  const handleCopy = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareOptions = [
    {
      name: 'WhatsApp',
      icon: MessageCircle,
      color: 'bg-green-500',
      action: () => {
        const text = `Join me on ORIGIN Health - Kenya's Universal Health ID. Manage all your medical records in one place. Use my code ${referralCode} for 1 month free: ${referralLink}`;
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
        recordShare('whatsapp');
      }
    },
    {
      name: 'Copy Link',
      icon: copied ? Check : Copy,
      color: 'bg-gray-600',
      action: handleCopy
    },
    {
      name: 'More',
      icon: Share2,
      color: 'bg-primary-500',
      action: () => {
        if (navigator.share) {
          navigator.share({
            title: 'Join ORIGIN Health',
            text: `Use my code ${referralCode} for 1 month free on ORIGIN Health - Kenya's Universal Health ID`,
            url: referralLink
          });
        }
        recordShare('native');
      }
    }
  ];

  const recordShare = (channel) => {
    const stored = JSON.parse(localStorage.getItem('origin_referrals') || '{}');
    const shares = stored.shares || [];
    shares.push({ channel, timestamp: new Date().toISOString() });
    localStorage.setItem('origin_referrals', JSON.stringify({
      ...stored,
      shares
    }));
  };

  // Calculate discount progress
  const freeMonths = Math.floor(stats.successful / 3); // 1 free month per 3 successful invites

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
            <h1 className="text-2xl font-bold text-gray-900">Invite Friends</h1>
            <p className="text-gray-500">Earn free months when friends join</p>
          </div>
        </div>
      </div>

      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-4 shadow-soft border border-gray-100 text-center">
              <div className="w-10 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <Users size={24} className="text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{stats.totalInvited}</p>
              <p className="text-sm text-gray-500">Invited</p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-soft border border-gray-100 text-center">
              <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <Check size={24} className="text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{stats.successful}</p>
              <p className="text-sm text-gray-500">Joined</p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-soft border border-gray-100 text-center">
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <Gift size={24} className="text-amber-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">KES {stats.creditsEarned}</p>
              <p className="text-sm text-gray-500">Credits</p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-soft border border-gray-100 text-center">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <Trophy size={24} className="text-purple-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{freeMonths}</p>
              <p className="text-sm text-gray-500">Free Months</p>
            </div>
          </div>

          {/* Progress to Free Subscription */}
          <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-2xl p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <TrendingUp size={24} />
                </div>
                <div>
                  <h3 className="font-semibold">Your Progress</h3>
                  <p className="text-sm text-white/80">{stats.successful} friends joined • {3 - (stats.successful % 3)} more for free month</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold">{Math.min((stats.successful % 3) / 3 * 100, 100).toFixed(0)}%</p>
                <p className="text-sm text-white/80">to next free month</p>
              </div>
            </div>
            <div className="w-full bg-white/20 rounded-full h-3">
              <div 
                className="bg-white rounded-full h-3 transition-all"
                style={{ width: `${Math.min((stats.successful % 3) / 3 * 100, 100)}%` }}
              />
            </div>
          </div>

          {/* Referral Code Section */}
          <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Gift size={32} className="text-primary-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Share ORIGIN, Earn Rewards</h3>
              <p className="text-gray-500">Friends get 1 month free. You earn credits when they subscribe.</p>
            </div>

            {/* Referral Code Display */}
            <div className="bg-gray-50 rounded-xl p-4 mb-4">
              <p className="text-sm text-gray-500 mb-2">Your Referral Code</p>
              <div className="flex items-center gap-3">
                <code className="flex-1 bg-white px-4 py-3 rounded-lg font-mono text-lg text-center border border-gray-200">
                  {referralCode}
                </code>
                <button
                  onClick={handleCopy}
                  className="p-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
                >
                  {copied ? <Check size={20} /> : <Copy size={20} />}
                </button>
              </div>
            </div>

            {/* Share Buttons */}
            <div className="flex gap-3">
              {shareOptions.map((option) => {
                const Icon = option.icon;
                return (
                  <button
                    key={option.name}
                    onClick={option.action}
                    className={`flex-1 py-3 ${option.color} text-white rounded-xl font-medium flex items-center justify-center gap-2 hover:opacity-90`}
                  >
                    <Icon size={20} />
                    {option.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* How It Works */}
          <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
            <h3 className="font-semibold text-gray-900 mb-4">How It Works</h3>
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-primary-600 font-bold">1</span>
                </div>
                <div>
                  <p className="font-medium text-gray-900">Share Your Code</p>
                  <p className="text-sm text-gray-500">Send your unique referral code to friends and family</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-primary-600 font-bold">2</span>
                </div>
                <div>
                  <p className="font-medium text-gray-900">They Join & Subscribe</p>
                  <p className="text-sm text-gray-500">Friend signs up with your code and upgrades to Plus or Pro</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-primary-600 font-bold">3</span>
                </div>
                <div>
                  <p className="font-medium text-gray-900">You Both Win</p>
                  <p className="text-sm text-gray-500">They get 1 month free. You earn 1 free month per 3 friends who subscribe.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Invitees List */}
          {invitees.length > 0 && (
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
              <h3 className="font-semibold text-gray-900 mb-4">Your Invites</h3>
              <div className="space-y-3">
                {invitees.map((invitee, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                        {invitee.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{invitee.name}</p>
                        <p className="text-sm text-gray-500">{invitee.status}</p>
                      </div>
                    </div>
                    {invitee.status === 'subscribed' && (
                      <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm font-medium">
                        +Month Free
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Motivation Card */}
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-6 border border-amber-100">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <Heart size={24} className="text-amber-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Help Others Take Control of Their Health</h3>
                <p className="text-sm text-gray-600 mb-3">
                  Every person you invite gets access to unified health records, potentially catching issues earlier and saving lives.
                </p>
                <div className="flex items-center gap-2 text-sm text-amber-700">
                  <Trophy size={16} />
                  <span>Top referrers this month: 1. James K. (12 invites), 2. Sarah N. (8 invites)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InviteScreen;
