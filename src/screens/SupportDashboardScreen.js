/**
 * Support Dashboard Screen
 * High-touch customer service dashboard with full patient context
 * Implements Alex Becker's strategy: dedicated support with complete visibility
 */

import React, { useState } from 'react';
import { 
  Users, 
  Search, 
  Activity, 
  Receipt, 
  MessageCircle, 
  Phone,
  Clock,
  FileText,
  CreditCard,
  CheckCircle2,
  X,
  Mail,
  Calendar,
  Building2
} from 'lucide-react';

// Mock support tickets and patient data
const SUPPORT_TICKETS = [
  {
    id: 'TKT-001',
    patientId: 'ORIGIN-KE-123456789',
    patientName: 'Brian Otieno',
    issue: 'Payment not reflecting',
    status: 'open',
    priority: 'high',
    createdAt: '2024-05-20T10:30:00',
    lastActivity: '2024-05-20T10:30:00',
    assignedTo: 'Support Agent 1',
    tags: ['payment', 'urgent']
  },
  {
    id: 'TKT-002',
    patientId: 'ORIGIN-KE-987654321',
    patientName: 'Sarah Kimani',
    issue: 'Cannot access lab results',
    status: 'in_progress',
    priority: 'medium',
    createdAt: '2024-05-19T14:20:00',
    lastActivity: '2024-05-20T09:15:00',
    assignedTo: 'Support Agent 2',
    tags: ['records', 'access']
  }
];

const MOCK_PATIENT_CONTEXT = {
  'ORIGIN-KE-123456789': {
    profile: {
      name: 'Brian Otieno',
      healthId: 'ORIGIN-KE-123456789',
      email: 'brian.otieno@email.com',
      phone: '+254 712 345 678',
      age: 32,
      gender: 'Male',
      registered: '2023-08-15'
    },
    visits: [
      {
        id: 'visit-2024-001',
        hospital: 'Nairobi Hospital',
        department: 'Cardiology',
        date: '2024-05-20',
        doctor: 'Dr. James Kimani',
        status: 'active',
        totalCost: 9500,
        paid: 500,
        pending: 9000
      }
    ],
    payments: [
      {
        trackingId: 'TRK-visit-2024-001-123456',
        receiptNumber: 'RCPT-123456',
        amount: 500,
        date: '2024-05-20T09:30:00',
        method: 'mpesa',
        services: ['Registration'],
        status: 'completed'
      }
    ],
    timeline: [
      {
        step: 'registration',
        title: 'Registration',
        completed: true,
        timestamp: '2024-05-20T09:30:00'
      },
      {
        step: 'consultation',
        title: 'Doctor Consultation',
        completed: true,
        timestamp: '2024-05-20T10:15:00'
      },
      {
        step: 'lab_tests',
        title: 'Laboratory Tests',
        completed: true,
        timestamp: '2024-05-20T10:45:00'
      },
      {
        step: 'billing',
        title: 'Billing & Payment',
        completed: false,
        timestamp: null
      }
    ],
    recentActivity: [
      { action: 'Payment made', details: 'KES 500 for Registration', time: '2 hours ago' },
      { action: 'Lab results uploaded', details: 'ECG, Lipid Profile, HbA1c', time: '3 hours ago' },
      { action: 'Consultation completed', details: 'Dr. James Kimani - Cardiology', time: '4 hours ago' }
    ]
  }
};

const SupportDashboardScreen = ({ isDesktop }) => {
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
    const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([]);

  const filteredTickets = SUPPORT_TICKETS.filter(ticket => 
    ticket.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    ticket.issue.toLowerCase().includes(searchQuery.toLowerCase()) ||
    ticket.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const patientContext = selectedTicket 
    ? MOCK_PATIENT_CONTEXT[selectedTicket.patientId] 
    : null;

  const handleSendMessage = () => {
    if (!chatMessage.trim()) return;
    
    setChatHistory(prev => [...prev, {
      sender: 'support',
      message: chatMessage,
      timestamp: new Date().toISOString()
    }]);
    setChatMessage('');
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-700';
      case 'medium': return 'bg-amber-100 text-amber-700';
      case 'low': return 'bg-blue-100 text-blue-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'open': return 'bg-emerald-100 text-emerald-700';
      case 'in_progress': return 'bg-blue-100 text-blue-700';
      case 'resolved': return 'bg-gray-100 text-gray-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className={`bg-white border-b border-gray-200 ${isDesktop ? 'px-8 py-6' : 'px-4 py-4'}`}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Support Dashboard</h1>
            <p className="text-gray-500">High-touch customer service with full patient context</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-xl">
              <Users size={20} className="text-emerald-600" />
              <span className="text-sm font-medium text-emerald-700">
                {SUPPORT_TICKETS.filter(t => t.status === 'open').length} Open Tickets
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-7xl mx-auto">
          {!selectedTicket ? (
            // Tickets List View
            <div className="space-y-6">
              {/* Search & Filters */}
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="text"
                    placeholder="Search by patient name, issue, or ticket ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div className="flex gap-2">
                  <button className="px-4 py-2 bg-primary-500 text-white rounded-xl hover:bg-primary-600 flex items-center gap-2">
                    <MessageCircle size={18} />
                    New Ticket
                  </button>
                </div>
              </div>

              {/* Tickets Table */}
              <div className="bg-white rounded-2xl shadow-soft border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Ticket</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Patient</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Issue</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Priority</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Status</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Last Activity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredTickets.map((ticket) => (
                        <tr 
                          key={ticket.id}
                          onClick={() => setSelectedTicket(ticket)}
                          className="hover:bg-gray-50 cursor-pointer transition-colors"
                        >
                          <td className="px-6 py-4">
                            <span className="font-mono text-sm text-primary-600">{ticket.id}</span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-medium text-gray-900">{ticket.patientName}</div>
                            <div className="text-sm text-gray-500">{ticket.patientId}</div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm text-gray-900">{ticket.issue}</div>
                            <div className="flex gap-1 mt-1">
                              {ticket.tags.map((tag, idx) => (
                                <span key={idx} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${getPriorityColor(ticket.priority)}`}>
                              {ticket.priority}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(ticket.status)}`}>
                              {ticket.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                              <Clock size={14} />
                              {new Date(ticket.lastActivity).toLocaleString()}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            // Patient Detail View
            <div className="space-y-6">
              {/* Back Button & Header */}
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setSelectedTicket(null)}
                  className="p-2 hover:bg-gray-200 rounded-xl"
                >
                  <X size={20} />
                </button>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{selectedTicket.patientName}</h2>
                  <p className="text-gray-500">{selectedTicket.patientId} • {selectedTicket.issue}</p>
                </div>
              </div>

              {patientContext && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left Column - Patient Profile */}
                  <div className="space-y-6">
                    {/* Profile Card */}
                    <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
                      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Users size={18} className="text-primary-600" />
                        Patient Profile
                      </h3>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Health ID</span>
                          <span className="font-mono text-sm">{patientContext.profile.healthId}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Email</span>
                          <span className="text-sm">{patientContext.profile.email}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Phone</span>
                          <span className="text-sm">{patientContext.profile.phone}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Age/Gender</span>
                          <span className="text-sm">{patientContext.profile.age} / {patientContext.profile.gender}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Registered</span>
                          <span className="text-sm">{patientContext.profile.registered}</span>
                        </div>
                      </div>
                      <div className="mt-4 pt-4 border-t border-gray-100 flex gap-2">
                        <button className="flex-1 py-2 bg-primary-50 text-primary-600 rounded-lg text-sm font-medium hover:bg-primary-100 flex items-center justify-center gap-2">
                          <Phone size={16} />
                          Call
                        </button>
                        <button className="flex-1 py-2 bg-primary-50 text-primary-600 rounded-lg text-sm font-medium hover:bg-primary-100 flex items-center justify-center gap-2">
                          <Mail size={16} />
                          Email
                        </button>
                      </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
                      <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
                      <div className="space-y-2">
                        <button className="w-full p-3 bg-gray-50 rounded-xl hover:bg-gray-100 text-left text-sm flex items-center gap-3">
                          <FileText size={16} className="text-primary-600" />
                          View Full Medical Records
                        </button>
                        <button className="w-full p-3 bg-gray-50 rounded-xl hover:bg-gray-100 text-left text-sm flex items-center gap-3">
                          <Receipt size={16} className="text-primary-600" />
                          View Payment History
                        </button>
                        <button className="w-full p-3 bg-gray-50 rounded-xl hover:bg-gray-100 text-left text-sm flex items-center gap-3">
                          <Calendar size={16} className="text-primary-600" />
                          View Appointment History
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Middle Column - Timeline & Payments */}
                  <div className="space-y-6 lg:col-span-2">
                    {/* Active Visit Context */}
                    <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
                      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Building2 size={18} className="text-primary-600" />
                        Active Visit Context
                      </h3>
                      {patientContext.visits.map((visit) => (
                        <div key={visit.id} className="bg-gray-50 rounded-xl p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <p className="font-medium text-gray-900">{visit.hospital}</p>
                              <p className="text-sm text-gray-500">{visit.department} • {visit.doctor}</p>
                            </div>
                            <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded-lg text-xs font-medium">
                              {visit.status}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div className="bg-white rounded-lg p-3">
                              <p className="text-gray-500">Total Cost</p>
                              <p className="font-semibold">KES {visit.totalCost.toLocaleString()}</p>
                            </div>
                            <div className="bg-white rounded-lg p-3">
                              <p className="text-gray-500">Paid</p>
                              <p className="font-semibold text-emerald-600">KES {visit.paid.toLocaleString()}</p>
                            </div>
                            <div className="bg-white rounded-lg p-3">
                              <p className="text-gray-500">Pending</p>
                              <p className="font-semibold text-amber-600">KES {visit.pending.toLocaleString()}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Visit Timeline */}
                    <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
                      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Activity size={18} className="text-primary-600" />
                        Visit Timeline Progress
                      </h3>
                      <div className="relative">
                        {patientContext.timeline.map((step, idx) => (
                          <div key={step.step} className="flex gap-4 pb-4 last:pb-0">
                            <div className="flex flex-col items-center">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                step.completed 
                                  ? 'bg-emerald-100 text-emerald-600' 
                                  : 'bg-gray-100 text-gray-400'
                              }`}>
                                {step.completed ? <CheckCircle2 size={16} /> : <Clock size={16} />}
                              </div>
                              {idx < patientContext.timeline.length - 1 && (
                                <div className={`w-0.5 flex-1 my-2 ${
                                  step.completed ? 'bg-emerald-200' : 'bg-gray-200'
                                }`} />
                              )}
                            </div>
                            <div className="flex-1 pb-4">
                              <p className={`font-medium ${step.completed ? 'text-gray-900' : 'text-gray-500'}`}>
                                {step.title}
                              </p>
                              {step.timestamp && (
                                <p className="text-sm text-gray-500">
                                  {new Date(step.timestamp).toLocaleString()}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Payment Tracking */}
                    <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
                      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <CreditCard size={18} className="text-primary-600" />
                        Payment Tracking (Print Tracking)
                      </h3>
                      <div className="space-y-3">
                        {patientContext.payments.map((payment) => (
                          <div key={payment.trackingId} className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <p className="font-mono text-sm text-emerald-700">{payment.trackingId}</p>
                                <p className="text-sm text-gray-600">{payment.receiptNumber}</p>
                              </div>
                              <span className="font-bold text-emerald-700">
                                KES {payment.amount.toLocaleString()}
                              </span>
                            </div>
                            <div className="text-sm text-gray-600 mb-2">
                              <span className="text-gray-500">Services: </span>
                              {payment.services.join(', ')}
                            </div>
                            <div className="flex items-center gap-4 text-xs text-gray-500">
                              <span>{new Date(payment.date).toLocaleString()}</span>
                              <span className="capitalize">{payment.method}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Recent Activity */}
                    <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
                      <h3 className="font-semibold text-gray-900 mb-4">Recent Patient Activity</h3>
                      <div className="space-y-3">
                        {patientContext.recentActivity.map((activity, idx) => (
                          <div key={idx} className="flex items-start gap-3">
                            <div className="w-2 h-2 bg-primary-400 rounded-full mt-2" />
                            <div className="flex-1">
                              <p className="text-sm font-medium text-gray-900">{activity.action}</p>
                              <p className="text-sm text-gray-500">{activity.details}</p>
                              <p className="text-xs text-gray-400 mt-1">{activity.time}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Support Chat */}
                    <div className="bg-white rounded-2xl p-6 shadow-soft border border-gray-100">
                      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <MessageCircle size={18} className="text-primary-600" />
                        Support Chat
                      </h3>
                      <div className="bg-gray-50 rounded-xl p-4 h-48 overflow-y-auto mb-4">
                        {chatHistory.length === 0 ? (
                          <p className="text-center text-gray-400 text-sm py-8">
                            Start a conversation with the patient...
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {chatHistory.map((msg, idx) => (
                              <div key={idx} className={`flex ${msg.sender === 'support' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] px-4 py-2 rounded-xl text-sm ${
                                  msg.sender === 'support' 
                                    ? 'bg-primary-500 text-white' 
                                    : 'bg-white text-gray-700'
                                }`}>
                                  {msg.message}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={chatMessage}
                          onChange={(e) => setChatMessage(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                          placeholder="Type a message..."
                          className="flex-1 px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                        <button
                          onClick={handleSendMessage}
                          className="px-4 py-2 bg-primary-500 text-white rounded-xl hover:bg-primary-600"
                        >
                          Send
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SupportDashboardScreen;
