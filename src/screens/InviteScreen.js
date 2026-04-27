/**
 * Invite Friends Screen - WhatsApp Model
 * Mission-driven growth: Help friends access their health data for FREE
 * No rewards needed - it's about helping others
 */

import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  Heart, 
  Users, 
  Share2, 
  Copy,
  Check,
  MessageCircle,
  Globe,
  TrendingUp,
  Shield
} from 'lucide-react';

const InviteScreen = ({ isDesktop, onBack, currentUser }) => {
  const [referralCode, setReferralCode] = useState('');
  const [referralLink, setReferralLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [invitees, setInvitees] = useState([]);
  const [stats, setStats] = useState({
    totalInvited: 0,
    joined: 0,
    livesImpacted: 0
  });

  useEffect(() => {
    const code = currentUser?.healthId?.replace(/[^A-Z0-9]/g, '').slice(-8) || 'ORIGIN' + Math.random().toString(36).substr(2, 6).toUpperCase();
    setReferralCode(code);
    setReferralLink(`https://origin.health/join/${code}`);
    
    const stored = localStorage.getItem('origin_referrals');
    if (stored) {
      const data = JSON.parse(stored);
      setInvitees(data.invitees || []);
      setStats(data.stats || { totalInvited: 0, joined: 0, livesImpacted: 0 });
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
        const text = `Hey! I just joined ORIGIN Health - Kenya's free universal health ID. All my medical records in one place, finally! Join for free: ${referralLink}`;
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
            title: 'Join ORIGIN Health - Free Forever',
            text: `Kenya's free universal health ID. All your medical records unified. Join for free:`,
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
    localStorage.setItem('origin_referrals', JSON.stringify({ ...stored, shares }));
  };

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className={`bg-white border-b border-gray-200 ${isDesktop ? 'px-8 py-6' : 'px-4 py-4'}`}>
        <div className="flex items-center gap-4">
          {onBack && (
            <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-xl">
              <ChevronLeft size={24} />
            </button>
          )}
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Spread the Word</h1>
            <p className="text-gray-500">Help friends access their health data for free</p>
          </div>
        </div>
      </div>

      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-4xl mx-auto space-y-6">

          {/* Mission Statement */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white text-center">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Heart size={32} />
            </div>
            <h2 className="text-xl font-bold mb-2">Health Data is a Human Right</h2>
            <p className="text-white/90">
              Every Kenyan deserves access to their complete medical history. 
              Help us make unified health records free for everyone.
            </p>
          </div>

          {/* Stats - Mission Impact */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-4 shadow-soft border border-gray-100 text-center">
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <Users size={20} className="text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{stats.totalInvited}</p>
              <p className="text-sm text-gray-500">Friends Invited</p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-soft border border-gray-100 text-center">
              <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <Check size={20} className="text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{stats.joined}</p>
              <p className="text-sm text-gray-500">Joined ORIGIN</p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-soft border border-gray-100 text-center">
              <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <Globe size={20} className="text-amber-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{stats.joined * 3}</p>
              <p className="text-sm text-gray-500">Lives Impacted*</p>
            </div>
          </div>
          <p className="text-center text-xs text-gray-400">*Estimated family members who benefit from unified health records</p>

          {/* Referral Section */}
          <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
            <div className="text-center mb-6">
              <h3 className="text-xl font-bold text-gray-900 mb-2">Share ORIGIN</h3>
              <p className="text-gray-500">Your friends join for FREE. No catch. No fees. Ever.</p>
            </div>

            {/* Referral Code */}
            <div className="bg-gray-50 rounded-xl p-4 mb-4">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Your Code</p>
                  <code className="block bg-white px-3 py-2 rounded-lg font-mono text-center border border-gray-200">
                    {referralCode}
                  </code>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">Friends Joined</p>
                  <div className="bg-white px-3 py-2 rounded-lg text-center border border-gray-200 font-bold text-emerald-600">
                    {stats.joined}
                  </div>
                </div>
              </div>
              <p className="text-sm text-gray-500 mb-2">Share Link</p>
              <div className="flex items-center gap-3">
                <code className="flex-1 bg-white px-4 py-3 rounded-lg font-mono text-sm text-center border border-gray-200 truncate">
                  {referralLink}
                </code>
                <button onClick={handleCopy} className="p-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600">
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

          {/* Impact Stories */}
          <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
            <h3 className="font-semibold text-gray-900 mb-4">Impact Stories</h3>
            <div className="space-y-4">
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-sm text-gray-600 mb-2">
                  "My grandmother's doctors finally saw her full medication history. 
                  ORIGIN prevented a dangerous drug interaction."
                </p>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center text-sm font-bold text-primary-600">
                    JM
                  </div>
                  <p className="text-sm font-medium">James M. • Invited by Sarah</p>
                </div>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-sm text-gray-600 mb-2">
                  "I moved from Mombasa to Nairobi. All my records moved with me. 
                  No starting over with new doctors."
                </p>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center text-sm font-bold text-emerald-600">
                    AN
                  </div>
                  <p className="text-sm font-medium">Amina N. • Invited by David</p>
                </div>
              </div>
            </div>
          </div>

          {/* Why Invite? */}
          <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
            <h3 className="font-semibold text-gray-900 mb-4">Why Invite Friends?</h3>
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <Shield size={16} className="text-emerald-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Save Lives</p>
                  <p className="text-sm text-gray-500">Emergency doctors see allergies and conditions instantly</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <TrendingUp size={16} className="text-emerald-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Better Healthcare</p>
                  <p className="text-sm text-gray-500">Doctors make informed decisions with complete history</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <Users size={16} className="text-emerald-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Stronger Network</p>
                  <p className="text-sm text-gray-500">More users = more hospitals join = better for everyone</p>
                </div>
              </div>
            </div>
          </div>

          {/* Invitees List */}
          {invitees.length > 0 && (
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
              <h3 className="font-semibold text-gray-900 mb-4">Friends You've Helped</h3>
              <div className="space-y-3">
                {invitees.map((invitee, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 font-bold">
                        {invitee.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{invitee.name}</p>
                        <p className="text-xs text-gray-500">Joined {invitee.date}</p>
                      </div>
                    </div>
                    <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm font-medium">
                      Onboarded
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bottom Stats */}
          <div className="bg-gray-100 rounded-2xl p-4 text-center">
            <p className="text-sm text-gray-600">
              <span className="font-bold text-emerald-600">10,000+ Kenyans</span> already use ORIGIN for free
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Join the movement for universal health access
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InviteScreen;
