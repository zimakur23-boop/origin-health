import React from 'react';
import { FlaskConical, Pill, Stethoscope, Scan, ChevronRight, FileText } from 'lucide-react';

const RecordItem = ({ record }) => {
  const iconConfig = {
    flask: { icon: FlaskConical, color: 'bg-blue-100 text-blue-600' },
    pill: { icon: Pill, color: 'bg-orange-100 text-orange-600' },
    stethoscope: { icon: Stethoscope, color: 'bg-green-100 text-green-600' },
    scan: { icon: Scan, color: 'bg-purple-100 text-purple-600' },
    file: { icon: FileText, color: 'bg-gray-100 text-gray-600' }
  };

  const { icon: Icon, color } = iconConfig[record.icon] || iconConfig.file;

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <button className="w-full bg-white rounded-xl p-4 flex items-center gap-4 border border-gray-100 hover:bg-gray-50 transition-colors active:scale-[0.98]">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon size={24} />
      </div>
      
      <div className="flex-1 text-left">
        <h3 className="font-semibold text-gray-900 text-sm">{record.title}</h3>
        <p className="text-xs text-gray-500 mt-0.5">{record.provider}</p>
      </div>
      
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-400">{formatDate(record.date)}</span>
        <ChevronRight size={16} className="text-gray-400" />
      </div>
    </button>
  );
};

export default RecordItem;
