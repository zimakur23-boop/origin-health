import React from 'react';
import { Menu, Bell, ChevronLeft, HelpCircle, Search } from 'lucide-react';

const Header = ({ 
  title, 
  showBack = false, 
  showMenu = false, 
  showBell = false, 
  showHelp = false,
  onBack,
  subtitle,
  isDesktop = false,
  notificationCount = 0,
  onNotificationClick,
  onHelpClick
}) => {
  if (isDesktop) {
    return (
      <header className="bg-white border-b border-gray-200 px-8 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {showBack && (
              <button 
                onClick={onBack}
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <ChevronLeft size={24} className="text-gray-700" />
              </button>
            )}
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
              {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Search */}
            <div className="relative hidden lg:block">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search records, hospitals..."
                className="w-64 pl-10 pr-4 py-2 bg-gray-100 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
              />
            </div>

            {/* Notifications */}
            <button 
              onClick={onNotificationClick}
              className="relative p-2 hover:bg-gray-100 rounded-xl transition-colors"
            >
              <Bell size={22} className="text-gray-700" />
              {notificationCount > 0 && (
                <span className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {notificationCount}
                </span>
              )}
            </button>

            {/* Help */}
            <button 
              onClick={onHelpClick}
              className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
            >
              <HelpCircle size={22} className="text-gray-700" />
            </button>
          </div>
        </div>
      </header>
    );
  }

  // Mobile Header
  return (
    <header className="bg-white px-4 py-3 safe-top border-b border-gray-100">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {showBack && (
            <button 
              onClick={onBack}
              className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition-colors"
            >
              <ChevronLeft size={24} className="text-gray-700" />
            </button>
          )}
          {showMenu && (
            <button className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition-colors">
              <Menu size={24} className="text-gray-700" />
            </button>
          )}
          <div>
            {title && (
              <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
            )}
            {subtitle && (
              <p className="text-sm text-gray-500">{subtitle}</p>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {showBell && (
            <button className="p-2 rounded-full hover:bg-gray-100 transition-colors relative">
              <Bell size={22} className="text-gray-700" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>
          )}
          {showHelp && (
            <button className="p-2 rounded-full hover:bg-gray-100 transition-colors">
              <HelpCircle size={22} className="text-gray-700" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
