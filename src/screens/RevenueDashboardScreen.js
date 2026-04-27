/**
 * Revenue Dashboard - Track ORIGIN Transaction Fees
 * Shows 1.5% fee revenue from patient payments
 */

import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  TrendingUp,
  DollarSign,
  Receipt,
  Building2,
  ArrowUpRight,
  Wallet
} from 'lucide-react';

const RevenueDashboardScreen = ({ isDesktop, onBack }) => {
  const [revenueData, setRevenueData] = useState({
    fees: 0,
    transactions: 0,
    history: []
  });

  useEffect(() => {
    const stored = localStorage.getItem('origin_revenue');
    if (stored) {
      setRevenueData(JSON.parse(stored));
    }
  }, []);

  // Calculate metrics
  const avgFee = revenueData.transactions > 0 
    ? Math.round(revenueData.fees / revenueData.transactions) 
    : 0;
  
  const totalVolume = revenueData.fees / 0.015; // Since fee is 1.5%
  
  const uniqueHospitals = [...new Set(revenueData.history.map(h => h.hospital))].length;

  const recentTransactions = revenueData.history.slice(-5).reverse();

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
            <h1 className="text-2xl font-bold text-gray-900">Revenue Dashboard</h1>
            <p className="text-gray-500">Track transaction fees (1.5% per payment)</p>
          </div>
        </div>
      </div>

      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-5xl mx-auto space-y-6">

          {/* Revenue Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white">
              <div className="flex items-center gap-2 mb-2">
                <Wallet size={20} className="text-white/80" />
                <span className="text-sm text-white/80">Total Fees</span>
              </div>
              <p className="text-3xl font-bold">KES {revenueData.fees.toLocaleString()}</p>
              <p className="text-sm text-white/70 mt-1">1.5% per transaction</p>
            </div>
            
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
              <div className="flex items-center gap-2 mb-2">
                <Receipt size={20} className="text-blue-500" />
                <span className="text-sm text-gray-500">Transactions</span>
              </div>
              <p className="text-3xl font-bold text-gray-900">{revenueData.transactions.toLocaleString()}</p>
              <p className="text-sm text-gray-400 mt-1">Total processed</p>
            </div>
            
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign size={20} className="text-amber-500" />
                <span className="text-sm text-gray-500">Avg Fee</span>
              </div>
              <p className="text-3xl font-bold text-gray-900">KES {avgFee.toLocaleString()}</p>
              <p className="text-sm text-gray-400 mt-1">Per transaction</p>
            </div>
            
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
              <div className="flex items-center gap-2 mb-2">
                <Building2 size={20} className="text-purple-500" />
                <span className="text-sm text-gray-500">Hospitals</span>
              </div>
              <p className="text-3xl font-bold text-gray-900">{uniqueHospitals}</p>
              <p className="text-sm text-gray-400 mt-1">Active partners</p>
            </div>
          </div>

          {/* Total Volume */}
          <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">Total Payment Volume</p>
                <p className="text-3xl font-bold text-gray-900">KES {Math.round(totalVolume).toLocaleString()}</p>
              </div>
              <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center">
                <TrendingUp size={32} className="text-emerald-600" />
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">ORIGIN Fee Rate:</span>
                <span className="font-medium text-emerald-600">1.5%</span>
              </div>
              <div className="flex justify-between text-sm mt-1">
                <span className="text-gray-500">ORIGIN Revenue:</span>
                <span className="font-medium text-emerald-600">KES {revenueData.fees.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm mt-1">
                <span className="text-gray-500">Hospitals Received:</span>
                <span className="font-medium text-blue-600">KES {Math.round(totalVolume - revenueData.fees).toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
            <h3 className="font-semibold text-gray-900 mb-4">Recent Transactions</h3>
            {recentTransactions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Receipt size={48} className="mx-auto mb-4 text-gray-300" />
                <p>No transactions yet</p>
                <p className="text-sm">Fees will appear here when patients make payments</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentTransactions.map((tx, idx) => (
                  <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                        <ArrowUpRight size={20} className="text-emerald-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{tx.hospital}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(tx.date).toLocaleDateString()} • {tx.totalAmount.toLocaleString()} KES
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-emerald-600">+KES {tx.originFee.toLocaleString()}</p>
                      <p className="text-xs text-gray-500">1.5% fee</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Revenue Projection */}
          <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-2xl p-6 text-white">
            <h3 className="font-semibold text-lg mb-4">Revenue Projection</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold">KES {(revenueData.fees * 4).toLocaleString()}</p>
                <p className="text-sm text-white/80">Monthly (4x current)</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">KES {(revenueData.fees * 12).toLocaleString()}</p>
                <p className="text-sm text-white/80">Annual (12x current)</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">KES {(revenueData.fees * 52).toLocaleString()}</p>
                <p className="text-sm text-white/80">Weekly rate × 52</p>
              </div>
            </div>
            <p className="text-sm text-white/70 mt-4 text-center">
              At 10,000 active users paying KES 5,000/month: KES 750,000/month revenue
            </p>
          </div>

          {/* How It Works */}
          <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
            <h3 className="font-semibold text-gray-900 mb-4">How Transaction Fees Work</h3>
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-blue-600">1</span>
                </div>
                <div>
                  <p className="font-medium text-gray-900">Patient Pays Bill</p>
                  <p className="text-sm text-gray-500">Patient pays KES 5,000 through ORIGIN</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-blue-600">2</span>
                </div>
                <div>
                  <p className="font-medium text-gray-900">1.5% Fee Deducted</p>
                  <p className="text-sm text-gray-500">ORIGIN keeps KES 75 (1.5% of KES 5,000)</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-blue-600">3</span>
                </div>
                <div>
                  <p className="font-medium text-gray-900">Hospital Receives Balance</p>
                  <p className="text-sm text-gray-500">Hospital gets KES 4,925 in their account</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default RevenueDashboardScreen;
