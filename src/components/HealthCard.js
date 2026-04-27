import React from 'react';
import { Heart, AlertTriangle, Pill, Scissors, ChevronRight, Stethoscope } from 'lucide-react';

const HealthCard = ({ type, count, label, onClick }) => {
  const config = {
    conditions: {
      icon: Heart,
      color: 'text-red-500',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-100'
    },
    allergies: {
      icon: AlertTriangle,
      color: 'text-orange-500',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-100'
    },
    medications: {
      icon: Pill,
      color: 'text-blue-500',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-100'
    },
    surgeries: {
      icon: Scissors,
      color: 'text-purple-500',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-100'
    }
  };

  const { icon: Icon, color, bgColor, borderColor } = config[type] || config.conditions;

  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center p-4 rounded-xl border ${borderColor} ${bgColor} min-w-[80px] transition-transform active:scale-95`}
    >
      <Icon size={24} className={color} />
      <span className="text-2xl font-bold text-gray-900 mt-2">{count}</span>
      <span className="text-xs text-gray-600 capitalize">{label}</span>
    </button>
  );
};

export const EmergencyCard = ({ onClick }) => {
  return (
    <button 
      onClick={onClick}
      className="w-full bg-red-50 border border-red-100 rounded-xl p-4 flex items-center justify-between active:scale-[0.98] transition-transform"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
          <Stethoscope size={20} className="text-red-600" />
        </div>
        <div className="text-left">
          <h3 className="font-semibold text-red-900">Emergency Access</h3>
          <p className="text-xs text-red-700">In an emergency, your critical medical information can save your life.</p>
        </div>
      </div>
      <div className="flex items-center text-red-600 text-sm font-medium">
        Tap for Emergency Access
        <ChevronRight size={16} />
      </div>
    </button>
  );
};

export const WelcomeCard = ({ name, onEmergencyCardClick }) => {
  return (
    <div className="bg-primary rounded-2xl p-5 text-white">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-white/80 text-sm mb-1">Hello, {name} 👋</p>
          <p className="text-white/60 text-xs mb-4">Your health summary</p>
          <button 
            onClick={onEmergencyCardClick}
            className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 hover:bg-white/30 transition-colors"
          >
            <Stethoscope size={16} />
            View Emergency Card
          </button>
        </div>
        <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center text-2xl">
          👤
        </div>
      </div>
    </div>
  );
};

export default HealthCard;
