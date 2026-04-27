import React, { useState } from 'react';
import { 
  ChevronLeft, 
  Search,
  HelpCircle,
  MessageCircle,
  Phone,
  Mail,
  FileText,
  Shield,
  CreditCard,
  Smartphone,
  ChevronRight,
  BookOpen,
  Video
} from 'lucide-react';

const HelpScreen = ({ isDesktop, onBack }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFaq, setExpandedFaq] = useState(null);
  const [activeCategory, setActiveCategory] = useState('all');

  const categories = [
    { id: 'all', label: 'All', icon: HelpCircle },
    { id: 'account', label: 'Account', icon: Shield },
    { id: 'billing', label: 'Billing', icon: CreditCard },
    { id: 'technical', label: 'Technical', icon: Smartphone },
    { id: 'medical', label: 'Medical Records', icon: FileText }
  ];

  const faqs = [
    {
      id: 1,
      category: 'account',
      question: 'How do I update my profile information?',
      answer: 'Go to Profile & Settings, then click "Edit Profile". You can update your personal details, emergency contacts, and profile picture. Changes are saved automatically.'
    },
    {
      id: 2,
      category: 'account',
      question: 'What is my Health ID and how do I share it?',
      answer: 'Your Health ID (e.g., ORIGIN-KE-123456789) is your unique identifier in the ORIGIN system. Share it with healthcare providers to give them access to your records. You can find it on your profile or digital ID card.'
    },
    {
      id: 3,
      category: 'billing',
      question: 'How do I pay my medical bills?',
      answer: 'Go to Payments & Bills, select the bill you want to pay, and choose your payment method. We accept M-Pesa, credit/debit cards, bank transfers, and insurance claims.'
    },
    {
      id: 4,
      category: 'billing',
      question: 'How does insurance integration work?',
      answer: 'ORIGIN integrates with NHIF and major private insurers. When you receive care at a connected hospital, your bill is automatically submitted for insurance processing. Track claims in the Payments section.'
    },
    {
      id: 5,
      category: 'billing',
      question: 'Can I get a refund if I overpay?',
      answer: 'Yes, overpayments are automatically refunded to your original payment method within 3-5 business days. Contact support if you haven\'t received your refund after 7 days.'
    },
    {
      id: 6,
      category: 'technical',
      question: 'How do I connect a new hospital?',
      answer: 'Go to Hospitals, click "Connect Another Hospital", and search for your healthcare provider. You\'ll need to verify your identity with the hospital to link your records.'
    },
    {
      id: 7,
      category: 'technical',
      question: 'Is my data secure?',
      answer: 'Absolutely. ORIGIN uses bank-grade encryption (256-bit SSL) and complies with HIPAA and GDPR standards. Your data is stored in secure, certified data centers. You control who can access your records.'
    },
    {
      id: 8,
      category: 'technical',
      question: 'Can I use ORIGIN offline?',
      answer: 'Yes, you can view your emergency information and downloaded records offline. However, real-time updates and hospital connections require an internet connection.'
    },
    {
      id: 9,
      category: 'medical',
      question: 'How do I view my lab results?',
      answer: 'Lab results appear in two places: 1) In the active visit tab when they\'re ready, and 2) In your Medical Records under the Lab Results category. You\'ll receive a notification when new results are available.'
    },
    {
      id: 10,
      category: 'medical',
      question: 'Can I share my records with a new doctor?',
      answer: 'Yes, use the Share Access feature to generate temporary access links or QR codes. You can set expiry dates and control what information is shared. You can also revoke access at any time.'
    },
    {
      id: 11,
      category: 'medical',
      question: 'How do I book an appointment?',
      answer: 'Go to Appointments, click "Book New", select your hospital and department, choose a date and time, and confirm. You\'ll receive confirmation via SMS and email.'
    },
    {
      id: 12,
      category: 'medical',
      question: 'What happens in an emergency?',
      answer: 'Tap the Emergency button for instant access to critical information (blood type, allergies, conditions). First responders can scan your QR code or use your Health ID to access life-saving information.'
    }
  ];

  const guides = [
    {
      title: 'Getting Started with ORIGIN',
      description: 'Learn the basics of managing your health records',
      icon: BookOpen,
      duration: '5 min read'
    },
    {
      title: 'Video: How to Book Appointments',
      description: 'Step-by-step guide to scheduling medical visits',
      icon: Video,
      duration: '3 min video'
    },
    {
      title: 'Understanding Your Visit Tabs',
      description: 'Navigate hospital visits, billing, and communications',
      icon: FileText,
      duration: '4 min read'
    }
  ];

  const filteredFaqs = faqs.filter(faq => {
    const matchesSearch = faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === 'all' || faq.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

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
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
              <HelpCircle size={24} className="text-primary-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Help & Support</h1>
              <p className="text-gray-500">Find answers to your questions</p>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="relative mt-6 max-w-2xl">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search for help... (e.g., 'How do I pay bills?')"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-4 bg-gray-100 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        {/* Categories */}
        <div className="flex gap-2 mt-6 overflow-x-auto pb-2">
          {categories.map(cat => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  activeCategory === cat.id
                    ? 'bg-primary-500 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Icon size={16} />
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-4xl mx-auto">
          {/* FAQs */}
          <div className="mb-8">
            <h2 className="text-lg font-bold text-gray-900 mb-4">
              Frequently Asked Questions
              {filteredFaqs.length > 0 && (
                <span className="ml-2 text-sm font-normal text-gray-500">
                  ({filteredFaqs.length} results)
                </span>
              )}
            </h2>
            
            <div className="space-y-3">
              {filteredFaqs.map(faq => (
                <div 
                  key={faq.id}
                  className="bg-white rounded-xl shadow-soft border border-gray-100 overflow-hidden"
                >
                  <button
                    onClick={() => setExpandedFaq(expandedFaq === faq.id ? null : faq.id)}
                    className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition-colors"
                  >
                    <span className="font-medium text-gray-900 pr-4">{faq.question}</span>
                    <ChevronRight 
                      size={20} 
                      className={`text-gray-400 flex-shrink-0 transition-transform ${
                        expandedFaq === faq.id ? 'rotate-90' : ''
                      }`}
                    />
                  </button>
                  {expandedFaq === faq.id && (
                    <div className="px-4 pb-4">
                      <p className="text-gray-600 leading-relaxed">{faq.answer}</p>
                    </div>
                  )}
                </div>
              ))}
              
              {filteredFaqs.length === 0 && (
                <div className="text-center py-8">
                  <HelpCircle size={48} className="text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No results found</p>
                  <p className="text-sm text-gray-400 mt-1">Try different keywords or browse categories</p>
                </div>
              )}
            </div>
          </div>

          {/* Guides */}
          <div className="mb-8">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Guides & Tutorials</h2>
            <div className={`grid gap-4 ${isDesktop ? 'grid-cols-3' : 'grid-cols-1'}`}>
              {guides.map((guide, idx) => {
                const Icon = guide.icon;
                return (
                  <button
                    key={idx}
                    className="bg-white rounded-xl p-5 shadow-soft border border-gray-100 hover:shadow-medium transition-all text-left"
                  >
                    <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center mb-3">
                      <Icon size={24} className="text-primary-600" />
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-1">{guide.title}</h3>
                    <p className="text-sm text-gray-500 mb-2">{guide.description}</p>
                    <p className="text-xs text-gray-400">{guide.duration}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Contact Support */}
          <div className="bg-gradient-to-br from-primary-600 to-primary-800 rounded-2xl p-6 text-white">
            <h2 className="text-xl font-bold mb-2">Still need help?</h2>
            <p className="text-primary-100 mb-6">Our support team is available 24/7 to assist you</p>
            
            <div className={`grid gap-4 ${isDesktop ? 'grid-cols-3' : 'grid-cols-1'}`}>
              <button className="flex items-center gap-3 p-4 bg-white/20 backdrop-blur-sm rounded-xl hover:bg-white/30 transition-colors">
                <MessageCircle size={24} />
                <div className="text-left">
                  <p className="font-medium">Live Chat</p>
                  <p className="text-xs text-primary-200">Response in 2 min</p>
                </div>
              </button>
              <button className="flex items-center gap-3 p-4 bg-white/20 backdrop-blur-sm rounded-xl hover:bg-white/30 transition-colors">
                <Phone size={24} />
                <div className="text-left">
                  <p className="font-medium">Call Us</p>
                  <p className="text-xs text-primary-200">+254 700 123 456</p>
                </div>
              </button>
              <button className="flex items-center gap-3 p-4 bg-white/20 backdrop-blur-sm rounded-xl hover:bg-white/30 transition-colors">
                <Mail size={24} />
                <div className="text-left">
                  <p className="font-medium">Email</p>
                  <p className="text-xs text-primary-200">support@origin.health</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelpScreen;
