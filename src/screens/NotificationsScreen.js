import React, { useState } from 'react';
import { 
  ChevronLeft, 
  Bell, 
  CheckCircle2,
  Trash2,
  Stethoscope,
  CreditCard,
  FileText,
  Calendar,
  Clock,
  Settings,
  X
} from 'lucide-react';
import { patientData } from '../data/store';

const NotificationsScreen = ({ isDesktop, onBack, onClose }) => {
  const [notifications, setNotifications] = useState(patientData.notifications);
  const [filter, setFilter] = useState('all');

  const filterOptions = [
    { id: 'all', label: 'All' },
    { id: 'unread', label: 'Unread' },
    { id: 'appointments', label: 'Appointments' },
    { id: 'billing', label: 'Billing' },
    { id: 'medical', label: 'Medical' }
  ];

  const getIcon = (type) => {
    switch (type) {
      case 'appointment':
        return { icon: Calendar, color: 'bg-blue-100 text-blue-600' };
      case 'billing':
        return { icon: CreditCard, color: 'bg-amber-100 text-amber-600' };
      case 'lab':
      case 'imaging':
        return { icon: FileText, color: 'bg-purple-100 text-purple-600' };
      case 'medication':
        return { icon: Stethoscope, color: 'bg-emerald-100 text-emerald-600' };
      default:
        return { icon: Bell, color: 'bg-gray-100 text-gray-600' };
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };

  const markAsRead = (id) => {
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const deleteNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const filteredNotifications = notifications.filter(n => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !n.read;
    if (filter === 'appointments') return n.type === 'appointment';
    if (filter === 'billing') return n.type === 'billing';
    if (filter === 'medical') return ['lab', 'imaging', 'medication'].includes(n.type);
    return true;
  });

  const unreadCount = notifications.filter(n => !n.read).length;

  // Desktop version is a dropdown/panel
  if (isDesktop && onClose) {
    return (
      <div className="absolute top-full right-0 mt-2 w-96 bg-white rounded-2xl shadow-strong border border-gray-200 z-50 max-h-[80vh] flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell size={20} className="text-primary-600" />
              <h2 className="font-bold text-gray-900">Notifications</h2>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">
                  {unreadCount}
                </span>
              )}
            </div>
            <button 
              onClick={onClose}
              className="p-1.5 hover:bg-gray-100 rounded-lg"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredNotifications.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {filteredNotifications.map(notification => {
                const { icon: Icon, color } = getIcon(notification.type);
                return (
                  <div 
                    key={notification.id}
                    className={`p-4 hover:bg-gray-50 transition-colors cursor-pointer ${
                      !notification.read ? 'bg-blue-50/50' : ''
                    }`}
                    onClick={() => markAsRead(notification.id)}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 ${color} rounded-lg flex items-center justify-center flex-shrink-0`}>
                        <Icon size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm ${!notification.read ? 'font-semibold' : ''} text-gray-900`}>
                          {notification.title}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                          {notification.message}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {formatTime(notification.timestamp)}
                        </p>
                      </div>
                      {!notification.read && (
                        <span className="w-2 h-2 bg-primary-500 rounded-full flex-shrink-0 mt-1" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <Bell size={40} className="text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-500">No notifications</p>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-200">
          <button 
            onClick={onBack}
            className="w-full py-2 text-center text-sm text-primary-600 font-medium hover:bg-primary-50 rounded-lg"
          >
            View All Notifications
          </button>
        </div>
      </div>
    );
  }

  // Full page version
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
            <div className="flex items-center gap-3">
              <div className="relative">
                <Bell size={28} className="text-primary-600" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
                <p className="text-gray-500">{unreadCount} unread notifications</p>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {unreadCount > 0 && (
              <button 
                onClick={markAllAsRead}
                className="flex items-center gap-2 px-4 py-2 text-primary-600 hover:bg-primary-50 rounded-xl"
              >
                <CheckCircle2 size={18} />
                Mark all read
              </button>
            )}
            <button className="p-2 hover:bg-gray-100 rounded-xl">
              <Settings size={20} className="text-gray-600" />
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mt-6 overflow-x-auto pb-2">
          {filterOptions.map(option => (
            <button
              key={option.id}
              onClick={() => setFilter(option.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                filter === option.id
                  ? 'bg-primary-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {option.label}
              {option.id === 'unread' && unreadCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 bg-red-500 text-white text-xs rounded-full">
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className={`${isDesktop ? 'p-8' : 'p-4'}`}>
        <div className="max-w-3xl mx-auto space-y-3">
          {filteredNotifications.length > 0 ? (
            filteredNotifications.map(notification => {
              const { icon: Icon, color } = getIcon(notification.type);
              return (
                <div 
                  key={notification.id}
                  className={`bg-white rounded-xl p-4 shadow-soft border ${
                    !notification.read ? 'border-primary-200' : 'border-gray-100'
                  } hover:shadow-medium transition-all`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center flex-shrink-0`}>
                      <Icon size={24} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className={`font-semibold ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
                            {notification.title}
                          </p>
                          <p className="text-sm text-gray-500 mt-1">
                            {notification.message}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {!notification.read && (
                            <button
                              onClick={() => markAsRead(notification.id)}
                              className="p-1.5 text-primary-600 hover:bg-primary-50 rounded-lg"
                              title="Mark as read"
                            >
                              <CheckCircle2 size={18} />
                            </button>
                          )}
                          <button
                            onClick={() => deleteNotification(notification.id)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                            title="Delete"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 mt-3 text-xs text-gray-400">
                        <span className="flex items-center gap-1">
                          <Clock size={14} />
                          {formatTime(notification.timestamp)}
                        </span>
                        {notification.source && (
                          <span className="flex items-center gap-1">
                            <Stethoscope size={14} />
                            {notification.source}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Bell size={40} className="text-gray-400" />
              </div>
              <p className="text-gray-500">No notifications</p>
              <p className="text-sm text-gray-400 mt-1">You're all caught up!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationsScreen;
