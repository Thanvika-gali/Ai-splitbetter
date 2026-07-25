import React from 'react';

interface StatCardProps {
  label: string;
  amount: number;
  type: 'owe' | 'owed' | 'net' | 'neutral';
  icon: React.ReactNode;
}

export const StatCard: React.FC<StatCardProps> = ({ label, amount, type, icon }) => {
  const formattingOptions = {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  };

  const formattedAmount = Math.abs(amount).toLocaleString('en-US', formattingOptions);

  const colors = {
    owe: {
      bg: 'bg-red-50/50',
      border: 'border-red-100',
      text: 'text-danger',
      indicator: 'bg-danger/10 text-danger',
    },
    owed: {
      bg: 'bg-emerald-50/50',
      border: 'border-emerald-100',
      text: 'text-success',
      indicator: 'bg-success/10 text-success',
    },
    net: {
      bg: amount >= 0 ? 'bg-blue-50/40' : 'bg-red-50/40',
      border: amount >= 0 ? 'border-blue-100/80' : 'border-red-100/80',
      text: amount >= 0 ? 'text-primary' : 'text-danger',
      indicator: amount >= 0 ? 'bg-primary/10 text-primary' : 'bg-danger/10 text-danger',
    },
    neutral: {
      bg: 'bg-slate-50/50',
      border: 'border-slate-100',
      text: 'text-slate-800',
      indicator: 'bg-slate-100 text-slate-600',
    },
  };

  const activeColor = colors[type];

  return (
    <div className={`p-5 rounded-2xl border ${activeColor.border} bg-white hover:-translate-y-0.5 transition-all duration-300 shadow-premium flex items-center justify-between`}>
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
          {label}
        </span>
        <span className={`text-2xl font-semibold tracking-tight ${activeColor.text}`}>
          {amount < 0 ? '-' : ''}${formattedAmount}
        </span>
      </div>
      <div className={`p-3 rounded-xl ${activeColor.indicator} shrink-0`}>
        {icon}
      </div>
    </div>
  );
};
