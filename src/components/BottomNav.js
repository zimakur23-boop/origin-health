import React from 'react';
import { Home, FileText, PlusCircle, Share2, User } from 'lucide-react';

const BottomNav = ({ currentScreen, onNavigate }) => {
  const navItems = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'records', icon: FileText, label: 'Records' },
    { id: 'add', icon: PlusCircle, label: 'Add', isCenter: true },
    { id: 'share', icon: Share2, label: 'Share' },
    { id: 'profile', icon: User, label: 'Profile' },
  ];

  const handleClick = (id) => {
    if (id === 'add') {
      // In a real app, this would open an add record modal
      alert('Add new record - Would open camera/document upload');
      return;
    }
    onNavigate(id);
  };

  return (
    <nav className="bg-white border-t border-gray-200 px-4 py-2 safe-bottom">
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentScreen === item.id;
          
          if (item.isCenter) {
            return (
              <button
                key={item.id}
                onClick={() => handleClick(item.id)}
                className="relative -top-3 bg-primary text-white p-3 rounded-full shadow-lg hover:bg-primary-light transition-colors active:scale-95"
              >
                <Icon size={24} />
              </button>
            );
          }

          return (
            <button
              key={item.id}
              onClick={() => handleClick(item.id)}
              className={`flex flex-col items-center gap-1 py-1 px-3 transition-colors ${
                isActive ? 'text-primary' : 'text-gray-400'
              }`}
            >
              <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
              <span className={`text-xs ${isActive ? 'font-medium' : ''}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
