import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  CreditCard, 
  Wallet,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  Receipt,
  Download,
  Smartphone,
  Landmark,
  Shield,
  X,
  Activity
} from 'lucide-react';
import { patientData } from '../data/store';

const PaymentsScreen = ({ isDesktop, onBack }) => {
  const [activeTab, setActiveTab] = useState('pending');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('mpesa');
  const [billsList, setBillsList] = useState([]);

  const { visitTabs } = patientData;

  // Initialize bills from visit tabs
  useEffect(() => {
    if (!visitTabs || !Array.isArray(visitTabs)) {
      setBillsList([]);
      return;
    }
    const initialBills = visitTabs.map(v => ({
      id: v.id,
      hospital: v.hospitalName,
      hospitalLogo: v.hospitalLogo,
      description: `${v.department} Visit`,
      date: v.openedAt,
      totalAmount: v.totalCost,
      paidAmount: v.amountPaid || 0,
      pendingAmount: v.patientBalance,
      paid: v.paymentStatus === 'paid',
      items: (v.timeline || []).filter(t => t.cost > 0).map(t => ({
        item: t.title,
        cost: t.cost,
        paid: t.paid
      }))
    }));
    setBillsList(initialBills);
  }, [visitTabs]);

  // Use billsList if available, otherwise calculate from visit tabs
  const bills = billsList.length > 0 ? {
    pending: billsList.filter(b => !b.paid && b.pendingAmount > 0),
    paid: billsList.filter(b => b.paid || b.pendingAmount === 0)
  } : {
    pending: (visitTabs || []).filter(v => v.paymentStatus !== 'paid').map(v => ({
      id: v.id,
      hospital: v.hospitalName,
      hospitalLogo: v.hospitalLogo,
      description: `${v.department} Visit`,
      date: v.openedAt,
      totalAmount: v.totalCost,
      paidAmount: v.amountPaid,
      pendingAmount: v.patientBalance,
      insurancePending: v.insurancePending,
      status: v.patientBalance > 0 ? 'payment_required' : 'insurance_processing',
      items: (v.timeline || []).filter(t => t.cost > 0).map(t => ({
        item: t.title,
        cost: t.cost,
        paid: t.paid
      }))
    })),
    paid: (visitTabs || []).filter(v => v.paymentStatus === 'paid').map(v => ({
      id: v.id,
      hospital: v.hospitalName,
      hospitalLogo: v.hospitalLogo,
      description: `${v.department} Visit`,
      date: v.closedAt || v.openedAt,
      totalAmount: v.totalCost,
      paidAmount: v.totalCost,
      pendingAmount: 0,
      status: 'paid',
      receiptNumber: `RCPT-${v.id.split('-')[2]}-001`,
      items: (v.timeline || []).filter(t => t.cost > 0).map(t => ({
        item: t.title,
        cost: t.cost,
        paid: true
      }))
    }))
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const PaymentModal = () => {
    const [processing, setProcessing] = useState(false);
    const [paymentNotes, setPaymentNotes] = useState('');
    const [email, setEmail] = useState('');
    const [showReceipt, setShowReceipt] = useState(false);
    const [receiptData, setReceiptData] = useState(null);

    // Calculate ORIGIN service fee (1.5%)
    const originFee = Math.round(selectedBill.pendingAmount * 0.015);
    const hospitalReceives = selectedBill.pendingAmount - originFee;

    const handlePayment = () => {
      setProcessing(true);
      setTimeout(() => {
        const receiptNum = `RCPT-${Date.now().toString().slice(-6)}`;
        const trackingId = `TRK-${selectedBill.id}-${Date.now().toString().slice(-6)}`;
        const paidDate = new Date().toISOString();
        
        // Calculate fee for this transaction
        const feeAmount = Math.round(selectedBill.pendingAmount * 0.015);
        
        // Update the bill status - PRINT TRACKING: mark individual items as paid
        setBillsList(prev => prev.map(bill => {
          if (bill.id === selectedBill.id) {
            return {
              ...bill,
              paid: true,
              paidAmount: bill.totalAmount,
              pendingAmount: 0,
              receiptNumber: receiptNum,
              trackingId: trackingId,
              paidDate: paidDate,
              paymentMethod: paymentMethod,
              paymentNotes: paymentNotes,
              // Mark all items as paid (print tracking at service level)
              items: (bill.items || []).map(item => ({
                ...item,
                paid: true,
                paidAt: paidDate,
                paymentTrackingId: trackingId
              }))
            };
          }
          return bill;
        }));
        
        // Save email for backup if provided
        if (email) {
          localStorage.setItem('origin_backup_email', email);
        }
        
        // Store payment tracking data for cross-reference
        const paymentTrackingData = {
          trackingId,
          receiptNumber: receiptNum,
          billId: selectedBill.id,
          hospital: selectedBill.hospital,
          services: (selectedBill.items || []).map(i => i.item),
          paidDate,
          email,
          amount: selectedBill.totalAmount,
          originFee: feeAmount,
          hospitalReceives: selectedBill.totalAmount - feeAmount
        };
        
        // Track ORIGIN fee revenue
        const revenueData = JSON.parse(localStorage.getItem('origin_revenue') || '{"fees": 0, "transactions": 0, "history": []}');
        revenueData.fees += feeAmount;
        revenueData.transactions += 1;
        revenueData.history.push({
          date: paidDate,
          billId: selectedBill.id,
          hospital: selectedBill.hospital,
          totalAmount: selectedBill.totalAmount,
          originFee: feeAmount,
          hospitalReceives: selectedBill.totalAmount - feeAmount
        });
        localStorage.setItem('origin_revenue', JSON.stringify(revenueData));
        
        // Save to localStorage for persistence (would be API call in production)
        const existingTracking = JSON.parse(localStorage.getItem('origin_payment_tracking') || '[]');
        existingTracking.push(paymentTrackingData);
        localStorage.setItem('origin_payment_tracking', JSON.stringify(existingTracking));
        
        setReceiptData({
          receiptNumber: receiptNum,
          trackingId: trackingId,
          paidDate: paidDate,
          hospital: selectedBill.hospital,
          description: selectedBill.description,
          totalAmount: selectedBill.totalAmount,
          paymentMethod: paymentMethod,
          notes: paymentNotes,
          email: email,
          services: (selectedBill.items || []).map(i => i.item),
          originFee: feeAmount,
          hospitalReceives: selectedBill.totalAmount - feeAmount
        });
        
        setProcessing(false);
        setShowReceipt(true);
      }, 2000);
    };

    const handleCloseReceipt = () => {
      setShowReceipt(false);
      setShowPaymentModal(false);
      setPaymentNotes('');
      setEmail('');
      setReceiptData(null);
    };

    const handleDownloadReceipt = () => {
      const servicesList = (receiptData.services || []).map(s => `  - ${s}`).join('\n');
      const feeAmount = receiptData.originFee || Math.round(receiptData.totalAmount * 0.015);
      const hospitalAmount = receiptData.hospitalReceives || (receiptData.totalAmount - feeAmount);
      const receiptText = `
ORIGIN HEALTH - PAYMENT RECEIPT
================================
Receipt No: ${receiptData.receiptNumber}
Tracking ID: ${receiptData.trackingId}
Date: ${new Date(receiptData.paidDate).toLocaleString()}
Email: ${receiptData.email || 'Not provided'}

Hospital: ${receiptData.hospital}
Service: ${receiptData.description}

Services Paid For:
${servicesList}

PAYMENT BREAKDOWN
-----------------
Bill Amount:          KES ${receiptData.totalAmount.toLocaleString()}
ORIGIN Fee (1.5%):  -KES ${feeAmount.toLocaleString()}
                     ------------------
Hospital Receives:   KES ${hospitalAmount.toLocaleString()}

Amount You Paid:    KES ${receiptData.totalAmount.toLocaleString()}
Payment Method:     ${receiptData.paymentMethod}
${receiptData.notes ? `Notes: ${receiptData.notes}` : ''}

---
Print Tracking: This receipt links your payment to specific 
medical services in your health record for complete audit trail.
---

ORIGIN Service Fee covers: Secure payment processing, instant 
receipt delivery, and health record linking.

Thank you for using ORIGIN Health!
      `;
      
      const blob = new Blob([receiptText], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Receipt-${receiptData.receiptNumber}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };

    if (showReceipt && receiptData) {
      return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full">
            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={32} className="text-emerald-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Payment Successful!</h2>
              <p className="text-gray-500 mb-6">Your payment has been processed successfully.</p>
              
              <div className="bg-gray-50 rounded-xl p-4 text-left mb-6">
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Receipt No:</span>
                  <span className="font-mono font-medium">{receiptData.receiptNumber}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Tracking ID:</span>
                  <span className="font-mono text-emerald-600 text-sm">{receiptData.trackingId}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Date:</span>
                  <span className="font-medium">{new Date(receiptData.paidDate).toLocaleString()}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Hospital:</span>
                  <span className="font-medium">{receiptData.hospital}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Amount:</span>
                  <span className="font-bold text-emerald-600">KES {receiptData.totalAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between mb-2 text-sm">
                  <span className="text-blue-600">ORIGIN Fee (1.5%):</span>
                  <span className="font-medium text-blue-600">KES {receiptData.originFee?.toLocaleString() || '0'}</span>
                </div>
                <div className="flex justify-between mb-2 text-sm">
                  <span className="text-gray-600">Hospital Receives:</span>
                  <span className="font-medium text-gray-700">KES {receiptData.hospitalReceives?.toLocaleString() || receiptData.totalAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Method:</span>
                  <span className="font-medium capitalize">{receiptData.paymentMethod.replace('_', ' ')}</span>
                </div>
                {receiptData.email && (
                  <div className="flex justify-between mt-2">
                    <span className="text-gray-600">Receipt sent to:</span>
                    <span className="font-medium text-sm">{receiptData.email}</span>
                  </div>
                )}
                {receiptData.services && receiptData.services.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <span className="text-gray-600 text-sm">Services Paid:</span>
                    <ul className="mt-1 space-y-1">
                      {receiptData.services.map((service, idx) => (
                        <li key={idx} className="text-sm text-gray-700 flex items-center gap-2">
                          <CheckCircle2 size={12} className="text-emerald-500" />
                          {service}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {receiptData.notes && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <span className="text-gray-600 text-sm">Notes:</span>
                    <p className="text-sm text-gray-700 mt-1">{receiptData.notes}</p>
                  </div>
                )}
              </div>
              
              <div className="flex gap-3">
                <button
                  onClick={handleDownloadReceipt}
                  className="flex-1 py-3 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 flex items-center justify-center gap-2"
                >
                  <Download size={20} />
                  Download Receipt
                </button>
                <button
                  onClick={handleCloseReceipt}
                  className="flex-1 py-3 border-2 border-gray-200 text-gray-700 font-semibold rounded-xl hover:bg-gray-50"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl max-w-md w-full">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Pay Bill</h2>
              <button 
                onClick={() => setShowPaymentModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Bill Summary */}
            <div className="bg-gray-50 rounded-xl p-4">
              <div className="flex items-center gap-3 mb-3">
                <span className="text-2xl">{selectedBill.hospitalLogo}</span>
                <div>
                  <p className="font-semibold text-gray-900">{selectedBill.hospital}</p>
                  <p className="text-sm text-gray-500">{selectedBill.description}</p>
                </div>
              </div>
              <div className="border-t border-gray-200 pt-3">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Total Bill</span>
                  <span className="font-medium">KES {selectedBill.totalAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Paid</span>
                  <span className="font-medium text-emerald-600">KES {selectedBill.paidAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-lg font-semibold mt-2 pt-2 border-t border-gray-200">
                  <span className="text-gray-900">Balance Due</span>
                  <span className="text-amber-600">KES {selectedBill.pendingAmount.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Payment Methods */}
            <div>
              <p className="font-medium text-gray-900 mb-3">Select Payment Method</p>
              <div className="space-y-2">
                <button
                  onClick={() => setPaymentMethod('mpesa')}
                  className={`w-full flex items-center gap-3 p-4 border-2 rounded-xl transition-colors ${
                    paymentMethod === 'mpesa' 
                      ? 'border-primary-500 bg-primary-50' 
                      : 'border-gray-200 hover:border-primary-300'
                  }`}
                >
                  <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <Smartphone size={20} className="text-emerald-600" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-medium text-gray-900">M-Pesa</p>
                    <p className="text-sm text-gray-500">Pay via M-Pesa mobile money</p>
                  </div>
                  {paymentMethod === 'mpesa' && <CheckCircle2 size={20} className="text-primary-500" />}
                </button>

                <button
                  onClick={() => setPaymentMethod('card')}
                  className={`w-full flex items-center gap-3 p-4 border-2 rounded-xl transition-colors ${
                    paymentMethod === 'card' 
                      ? 'border-primary-500 bg-primary-50' 
                      : 'border-gray-200 hover:border-primary-300'
                  }`}
                >
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <CreditCard size={20} className="text-blue-600" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-medium text-gray-900">Credit/Debit Card</p>
                    <p className="text-sm text-gray-500">Visa, Mastercard, Amex</p>
                  </div>
                  {paymentMethod === 'card' && <CheckCircle2 size={20} className="text-primary-500" />}
                </button>

                <button
                  onClick={() => setPaymentMethod('bank')}
                  className={`w-full flex items-center gap-3 p-4 border-2 rounded-xl transition-colors ${
                    paymentMethod === 'bank' 
                      ? 'border-primary-500 bg-primary-50' 
                      : 'border-gray-200 hover:border-primary-300'
                  }`}
                >
                  <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                    <Landmark size={20} className="text-amber-600" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-medium text-gray-900">Bank Transfer</p>
                    <p className="text-sm text-gray-500">Direct bank transfer</p>
                  </div>
                  {paymentMethod === 'bank' && <CheckCircle2 size={20} className="text-primary-500" />}
                </button>

                <button
                  onClick={() => setPaymentMethod('insurance')}
                  className={`w-full flex items-center gap-3 p-4 border-2 rounded-xl transition-colors ${
                    paymentMethod === 'insurance' 
                      ? 'border-primary-500 bg-primary-50' 
                      : 'border-gray-200 hover:border-primary-300'
                  }`}
                >
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Shield size={20} className="text-purple-600" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-medium text-gray-900">Insurance Claim</p>
                    <p className="text-sm text-gray-500">Submit to NHIF/Private Insurance</p>
                  </div>
                  {paymentMethod === 'insurance' && <CheckCircle2 size={20} className="text-primary-500" />}
                </button>
              </div>
            </div>

            {/* Print Tracking - Service Level Breakdown */}
            <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
              <div className="flex items-center gap-2 mb-3">
                <Activity size={18} className="text-emerald-600" />
                <p className="text-sm font-semibold text-emerald-900">Print Tracking: Services Being Paid</p>
              </div>
              <div className="space-y-2">
                {(selectedBill.items || []).map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${item.paid ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                      <span className={item.paid ? 'text-emerald-700 line-through' : 'text-gray-700'}>
                        {item.item}
                      </span>
                    </div>
                    <span className={`font-medium ${item.paid ? 'text-emerald-600' : 'text-gray-900'}`}>
                      KES {item.cost.toLocaleString()}
                      {item.paid && <span className="text-xs ml-1">(paid)</span>}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 pt-3 border-t border-emerald-200">
                <div className="flex justify-between text-sm">
                  <span className="text-emerald-800">Tracking ID:</span>
                  <span className="font-mono text-emerald-700">TRK-{selectedBill.id}-{Date.now().toString().slice(-6)}</span>
                </div>
                <p className="text-xs text-emerald-600 mt-1">
                  This payment will be linked to specific services in your health record for complete audit trail.
                </p>
              </div>
            </div>

            {/* Email for Receipt & Backup */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email for Receipt & Data Backup *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="your@email.com"
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                Receipt will be sent here. Used for data backup & recovery.
              </p>
            </div>

            {/* Payment Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Payment Notes (Optional)
              </label>
              <textarea
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                placeholder="Add any notes about this payment..."
                rows={3}
              />
            </div>

            {/* ORIGIN Service Fee Breakdown */}
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
              <div className="flex items-center gap-2 mb-3">
                <Receipt size={18} className="text-blue-600" />
                <p className="text-sm font-semibold text-blue-900">Payment Breakdown</p>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-700">Bill Amount:</span>
                  <span className="font-medium">KES {selectedBill.pendingAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-700">ORIGIN Service Fee (1.5%):</span>
                  <span className="font-medium text-blue-700">KES {originFee.toLocaleString()}</span>
                </div>
                <div className="border-t border-blue-200 pt-2 mt-2">
                  <div className="flex justify-between">
                    <span className="text-gray-800 font-medium">Total You'll Pay:</span>
                    <span className="font-bold text-gray-900">KES {selectedBill.pendingAmount.toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Hospital receives: KES {hospitalReceives.toLocaleString()}
                  </p>
                </div>
              </div>
              <p className="text-xs text-blue-600 mt-3">
                Fee covers secure payment processing, instant receipt delivery, and health record linking.
              </p>
            </div>

            {/* Pay Button */}
            <button
              onClick={handlePayment}
              disabled={processing || !email}
              className="w-full py-4 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {processing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Wallet size={20} />
                  Proceed to Pay KES {selectedBill.pendingAmount.toLocaleString()}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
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
              <h1 className="text-2xl font-bold text-gray-900">Payments & Bills</h1>
              <p className="text-gray-500">Manage your medical expenses</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button className="flex items-center gap-2 px-4 py-2 border-2 border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50">
              <Receipt size={20} />
              <span className="hidden sm:inline">View Receipts</span>
            </button>
            <button className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-xl hover:bg-primary-600">
              <Plus size={20} />
              <span className="hidden sm:inline">Add Payment Method</span>
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-4 border border-amber-200">
            <p className="text-sm text-amber-700 mb-1">Total Pending</p>
            <p className="text-2xl font-bold text-amber-800">
              KES {bills.pending.reduce((sum, b) => sum + b.pendingAmount, 0).toLocaleString()}
            </p>
          </div>
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
            <p className="text-sm text-blue-700 mb-1">Insurance Processing</p>
            <p className="text-2xl font-bold text-blue-800">
              KES {bills.pending.reduce((sum, b) => sum + (b.insurancePending || 0), 0).toLocaleString()}
            </p>
          </div>
          <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl p-4 border border-emerald-200">
            <p className="text-sm text-emerald-700 mb-1">Total Paid (This Year)</p>
            <p className="text-2xl font-bold text-emerald-800">
              KES {bills.paid.reduce((sum, b) => sum + b.totalAmount, 0).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-6 border-b border-gray-200">
          {['pending', 'paid'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 text-sm font-medium capitalize border-b-2 transition-colors ${
                activeTab === tab
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab} ({bills[tab].length})
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-4xl mx-auto space-y-4">
          {bills[activeTab].map(bill => (
            <div 
              key={bill.id}
              className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-primary-100 to-primary-200 rounded-2xl flex items-center justify-center text-3xl">
                    {bill.hospitalLogo}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{bill.hospital}</h3>
                    <p className="text-gray-500">{bill.description}</p>
                    <p className="text-sm text-gray-400">{formatDate(bill.date)}</p>
                  </div>
                </div>
                <div className="text-right">
                  {bill.status === 'paid' ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm font-medium">
                      <CheckCircle2 size={14} />
                      Paid
                    </span>
                  ) : bill.status === 'insurance_processing' ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                      <Clock size={14} />
                      Insurance Processing
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm font-medium">
                      <AlertCircle size={14} />
                      Payment Required
                    </span>
                  )}
                </div>
              </div>

              {/* Cost Breakdown */}
              <div className="bg-gray-50 rounded-xl p-4 mb-4">
                <p className="text-sm font-medium text-gray-700 mb-3">Bill Breakdown</p>
                <div className="space-y-2">
                  {(bill.items || []).map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span className="text-gray-600">{item.item}</span>
                      <span className={`font-medium ${item.paid ? 'text-emerald-600' : 'text-gray-900'}`}>
                        KES {item.cost.toLocaleString()}
                        {item.paid && <span className="text-xs ml-1">(paid)</span>}
                      </span>
                    </div>
                  ))}
                  <div className="border-t border-gray-200 pt-2 mt-2">
                    <div className="flex justify-between font-semibold">
                      <span className="text-gray-900">Total</span>
                      <span className="text-gray-900">KES {bill.totalAmount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                {bill.status === 'paid' ? (
                  <>
                    <button className="flex-1 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 flex items-center justify-center gap-2">
                      <Download size={18} />
                      Download Receipt
                    </button>
                    <button className="flex-1 py-2 border-2 border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50">
                      View Details
                    </button>
                  </>
                ) : (
                  <>
                    {bill.pendingAmount > 0 && (
                      <button 
                        onClick={() => {
                          setSelectedBill(bill);
                          setShowPaymentModal(true);
                        }}
                        className="flex-1 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 flex items-center justify-center gap-2"
                      >
                        <Wallet size={18} />
                        Pay KES {bill.pendingAmount.toLocaleString()}
                      </button>
                    )}
                    <button className="flex-1 py-2 border-2 border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center justify-center gap-2">
                      <Receipt size={18} />
                      View Bill
                    </button>
                    {bill.insurancePending > 0 && (
                      <button className="flex-1 py-2 border-2 border-blue-200 text-blue-600 rounded-lg hover:bg-blue-50">
                        Check Insurance
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}

          {bills[activeTab].length === 0 && (
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Receipt size={40} className="text-gray-400" />
              </div>
              <p className="text-gray-500">No {activeTab} bills</p>
            </div>
          )}
        </div>
      </div>

      {showPaymentModal && selectedBill && <PaymentModal />}
    </div>
  );
};

export default PaymentsScreen;
