import React, { useState } from 'react';
import { 
  ChevronLeft, 
  Clock, 
  MapPin, 
  Phone, 
  FileText, 
  MessageCircle,
  CreditCard,
  Pill,
  FlaskConical,
  Stethoscope,
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  Send,
  Calendar,
  Shield
} from 'lucide-react';

const VisitTabScreen = ({ visit, onBack, isDesktop }) => {
  const [activeTab, setActiveTab] = useState('timeline');
  const [message, setMessage] = useState('');

  const tabs = [
    { id: 'timeline', label: 'Timeline', icon: Clock },
    { id: 'documents', label: 'Documents', icon: FileText },
    { id: 'chat', label: 'Messages', icon: MessageCircle },
    { id: 'billing', label: 'Billing', icon: CreditCard },
  ];

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Pending';
    return new Date(timestamp).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '--:--';
    return new Date(timestamp).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 size={20} className="text-emerald-500" />;
      case 'active':
      case 'pending_payment':
        return <Circle size={20} className="text-blue-500 animate-pulse" />;
      case 'pending':
        return <Circle size={20} className="text-gray-400" />;
      default:
        return <Circle size={20} className="text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-emerald-50 border-emerald-200';
      case 'active':
      case 'pending_payment':
        return 'bg-blue-50 border-blue-200';
      case 'pending':
        return 'bg-gray-50 border-gray-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const renderTimeline = () => (
    <div className="space-y-4">
      <div className="relative">
        {/* Timeline Line */}
        <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary-500 via-primary-300 to-gray-200" />
        
        {visit.timeline.map((step, index) => (
          <div key={step.step} className="relative flex gap-4 pb-6 last:pb-0">
            {/* Timeline Dot */}
            <div className="relative z-10 flex-shrink-0">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${getStatusColor(step.status)}`}>
                {getStatusIcon(step.status)}
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 pt-1">
              <div className="bg-white rounded-xl p-4 shadow-soft border border-gray-100">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-semibold text-gray-900">{step.title}</h4>
                    <p className="text-sm text-gray-500">{step.description}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">{formatTime(step.timestamp)}</p>
                    {step.cost > 0 && (
                      <p className={`text-sm ${step.paid ? 'text-emerald-600' : 'text-amber-600'}`}>
                        KES {step.cost.toLocaleString()}
                        {step.paid && <span className="text-xs ml-1">(paid)</span>}
                      </p>
                    )}
                  </div>
                </div>

                {/* Step-specific details */}
                {step.step === 'consultation' && step.details?.prescriptions && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <p className="text-xs font-medium text-gray-500 uppercase mb-2">Prescriptions</p>
                    <div className="space-y-2">
                      {step.details.prescriptions.map((med, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-gray-50 rounded-lg p-2">
                          <Pill size={16} className="text-primary-500" />
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">{med.name} {med.dosage}</p>
                            <p className="text-xs text-gray-500">{med.frequency} • {med.duration}</p>
                          </div>
                          <span className="text-sm font-medium text-gray-700">KES {med.cost}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {step.step === 'lab_tests' && step.details?.tests && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <p className="text-xs font-medium text-gray-500 uppercase mb-2">Test Results</p>
                    <div className="space-y-2">
                      {step.details.tests.map((test, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-gray-50 rounded-lg p-2">
                          <div className="flex items-center gap-2">
                            <FlaskConical size={16} className={`${
                              test.status === 'normal' ? 'text-emerald-500' :
                              test.status === 'abnormal' ? 'text-red-500' :
                              'text-amber-500'
                            }`} />
                            <span className="text-sm font-medium text-gray-900">{test.name}</span>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            test.status === 'normal' ? 'bg-emerald-100 text-emerald-700' :
                            test.status === 'abnormal' ? 'bg-red-100 text-red-700' :
                            'bg-amber-100 text-amber-700'
                          }`}>
                            {test.result}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {step.step === 'billing' && step.details?.breakdown && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <p className="text-xs font-medium text-gray-500 uppercase mb-2">Cost Breakdown</p>
                    <div className="space-y-1">
                      {step.details.breakdown.map((item, idx) => (
                        <div key={idx} className="flex justify-between text-sm">
                          <span className="text-gray-600">{item.item}</span>
                          <span className="font-medium text-gray-900">KES {item.cost.toLocaleString()}</span>
                        </div>
                      ))}
                      <div className="border-t border-gray-200 pt-2 mt-2">
                        <div className="flex justify-between text-sm font-semibold">
                          <span className="text-gray-900">Total</span>
                          <span className="text-gray-900">KES {visit.totalCost.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {step.step === 'discharge' && step.details?.instructions && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <p className="text-xs font-medium text-gray-500 uppercase mb-2">Discharge Instructions</p>
                    <ul className="space-y-1">
                      {step.details.instructions.map((instruction, idx) => (
                        <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                          <CheckCircle2 size={14} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                          {instruction}
                        </li>
                      ))}
                    </ul>
                    {step.details.followUpDate && (
                      <div className="mt-3 p-3 bg-primary-50 rounded-lg">
                        <p className="text-sm text-primary-700 flex items-center gap-2">
                          <Calendar size={16} />
                          Follow-up: {formatDate(step.details.followUpDate)}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderDocuments = () => (
    <div className="grid gap-3">
      {visit.documents.map((doc) => (
        <div 
          key={doc.id} 
          className="flex items-center justify-between bg-white rounded-xl p-4 shadow-soft border border-gray-100 hover:shadow-medium transition-shadow cursor-pointer group"
        >
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
              doc.category === 'clinical' ? 'bg-blue-100 text-blue-600' :
              doc.category === 'lab' ? 'bg-emerald-100 text-emerald-600' :
              doc.category === 'imaging' ? 'bg-purple-100 text-purple-600' :
              'bg-gray-100 text-gray-600'
            }`}>
              <FileText size={20} />
            </div>
            <div>
              <p className="font-medium text-gray-900">{doc.name}</p>
              <p className="text-xs text-gray-500">{doc.size} • {formatDate(doc.uploadedAt)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <Download size={18} className="text-gray-500" />
            </button>
            <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <ExternalLink size={18} className="text-gray-500" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );

  const renderChat = () => (
    <div className="space-y-4">
      {visit.communications.map((msg) => (
        <div 
          key={msg.id} 
          className={`flex ${msg.from === 'patient' ? 'justify-end' : 'justify-start'}`}
        >
          <div className={`max-w-[80%] rounded-2xl p-4 ${
            msg.from === 'patient' 
              ? 'bg-primary-500 text-white' 
              : msg.type === 'billing'
                ? 'bg-amber-50 border border-amber-200'
                : 'bg-white border border-gray-200 shadow-soft'
          }`}>
            {msg.from !== 'patient' && (
              <p className={`text-xs font-medium mb-1 ${
                msg.type === 'billing' ? 'text-amber-700' : 'text-gray-500'
              }`}>
                {msg.fromName}
              </p>
            )}
            <p className={`text-sm ${msg.from === 'patient' ? 'text-white' : 'text-gray-700'}`}>
              {msg.message}
            </p>
            <p className={`text-xs mt-2 ${
              msg.from === 'patient' ? 'text-primary-100' : 'text-gray-400'
            }`}>
              {formatTime(msg.timestamp)}
            </p>
          </div>
        </div>
      ))}

      {/* Message Input */}
      <div className="flex gap-2 pt-4 border-t border-gray-200">
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
        <button className="px-4 py-3 bg-primary-500 text-white rounded-xl hover:bg-primary-600 transition-colors">
          <Send size={20} />
        </button>
      </div>
    </div>
  );

  const renderBilling = () => (
    <div className="space-y-4">
      {/* Payment Status Card */}
      <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900">Payment Summary</h3>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
            visit.paymentStatus === 'paid' 
              ? 'bg-emerald-100 text-emerald-700' 
              : 'bg-amber-100 text-amber-700'
          }`}>
            {visit.paymentStatus === 'paid' ? 'Fully Paid' : 'Payment Pending'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="p-4 bg-gray-50 rounded-xl">
            <p className="text-sm text-gray-500 mb-1">Total Bill</p>
            <p className="text-2xl font-bold text-gray-900">KES {visit.totalCost.toLocaleString()}</p>
          </div>
          <div className="p-4 bg-emerald-50 rounded-xl">
            <p className="text-sm text-emerald-600 mb-1">Paid</p>
            <p className="text-2xl font-bold text-emerald-700">KES {visit.amountPaid.toLocaleString()}</p>
          </div>
        </div>

        {visit.patientBalance > 0 && (
          <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-amber-700 font-medium">Outstanding Balance</p>
                <p className="text-xs text-amber-600">Insurance claim processing: KES {visit.insurancePending?.toLocaleString()}</p>
              </div>
              <p className="text-2xl font-bold text-amber-700">KES {visit.patientBalance.toLocaleString()}</p>
            </div>
          </div>
        )}

        {visit.patientBalance > 0 && (
          <div className="flex gap-3">
            <button className="flex-1 py-3 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 transition-colors flex items-center justify-center gap-2">
              <CreditCard size={18} />
              Pay with M-Pesa
            </button>
            <button className="flex-1 py-3 bg-white border-2 border-gray-200 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors">
              Pay with Card
            </button>
          </div>
        )}
      </div>

      {/* Insurance Info */}
      <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
        <h3 className="font-semibold text-gray-900 mb-4">Insurance Details</h3>
        <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
            <Shield size={24} className="text-blue-600" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-gray-900">NHIF Supreme Cover</p>
            <p className="text-sm text-gray-500">Member: NHIF-987654321</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-gray-900">Claim Status</p>
            <p className="text-xs text-amber-600">Processing</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className={`${isDesktop ? 'px-8 py-6' : 'px-4 py-4'}`}>
          <div className="flex items-start gap-4">
            <button 
              onClick={onBack}
              className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
            >
              <ChevronLeft size={24} className="text-gray-700" />
            </button>
            
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl">{visit.hospitalLogo}</span>
                <div>
                  <h1 className="text-xl font-bold text-gray-900">{visit.hospitalName}</h1>
                  <p className="text-sm text-gray-500">{visit.department} • {formatDate(visit.openedAt)}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <div className="flex items-center gap-1">
                  <Stethoscope size={16} />
                  <span>{visit.doctor}</span>
                </div>
                <div className="flex items-center gap-1">
                  <MapPin size={16} />
                  <span>Argwings Kodhek Rd, Nairobi</span>
                </div>
                <div className="flex items-center gap-1">
                  <Phone size={16} />
                  <span>+254 20 2845000</span>
                </div>
              </div>
            </div>

            {/* Visit Status Badge */}
            <div className={`px-4 py-2 rounded-full text-sm font-medium ${
              visit.status === 'active' 
                ? 'bg-amber-100 text-amber-700' 
                : 'bg-emerald-100 text-emerald-700'
            }`}>
              {visit.status === 'active' ? 'Active Visit' : 'Completed'}
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex gap-1 mt-6 border-b border-gray-200">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors border-b-2 ${
                    activeTab === tab.id
                      ? 'border-primary-500 text-primary-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Icon size={18} />
                  {tab.label}
                  {tab.id === 'chat' && visit.communications.some(c => !c.read) && (
                    <span className="w-2 h-2 bg-red-500 rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-4xl mx-auto">
          {activeTab === 'timeline' && renderTimeline()}
          {activeTab === 'documents' && renderDocuments()}
          {activeTab === 'chat' && renderChat()}
          {activeTab === 'billing' && renderBilling()}
        </div>
      </div>
    </div>
  );
};

export default VisitTabScreen;
