import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Avatar } from '../components/Avatar';
import { Copy, Check, Calendar, Shield, Share2 } from 'lucide-react';
import { Button } from '../components/Button';

export const Profile: React.FC = () => {
  const { user } = useApp();
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);

  const handleCopyId = () => {
    if (user?.expense_id) {
      navigator.clipboard.writeText(user.expense_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShareProfile = () => {
    if (user?.expense_id) {
      const shareText = `Hi! Let's split expenses on SplitBetter. Add me using my Expense ID: ${user.expense_id}`;
      if (navigator.share) {
        navigator.share({
          title: 'SplitBetter Profile',
          text: shareText,
          url: window.location.origin,
        }).then(() => {
          setShared(true);
          setTimeout(() => setShared(false), 2000);
        }).catch(() => {});
      } else {
        navigator.clipboard.writeText(shareText);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
      }
    }
  };

  const formattedDate = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'June 15, 2026';

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300 max-w-xl mx-auto text-left">
      
      {/* Header */}
      <div className="flex flex-col">
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-800">My Profile</h2>
        <span className="text-xs font-semibold text-slate-400 mt-1 uppercase tracking-wider">
          Manage your identity on SplitBetter
        </span>
      </div>

      {/* Profile Card */}
      <div className="bg-white border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-premium flex flex-col items-center text-center relative overflow-hidden gap-6">
        
        {/* Abstract Top Gradient Accent */}
        <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400" />
        
        {/* Avatar */}
        <Avatar name={user?.name || 'User'} url={user?.avatar_url} size="xl" className="shadow-md border-4 border-white mt-2" />

        {/* Profile Info */}
        <div className="flex flex-col">
          <h3 className="font-extrabold text-slate-800 text-xl leading-tight">{user?.name}</h3>
          <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider mt-1">{user?.email}</span>
        </div>

        {/* Expense ID Plate */}
        <div className="w-full bg-slate-50 border border-slate-100 p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-col items-center sm:items-start text-center sm:text-left gap-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Expense ID (Unique)</span>
            <code className="text-sm font-bold text-slate-700 tracking-wider font-mono">{user?.expense_id}</code>
          </div>
          
          <div className="flex gap-2 w-full sm:w-auto">
            <Button variant="secondary" size="sm" className="w-full sm:w-auto font-semibold py-2 text-xs" onClick={handleCopyId}>
              {copied ? <Check size={12} className="mr-1 text-success" /> : <Copy size={12} className="mr-1 text-slate-400" />}
              {copied ? 'Copied ID' : 'Copy ID'}
            </Button>
            <Button variant="secondary" size="sm" className="w-full sm:w-auto font-semibold py-2 text-xs" onClick={handleShareProfile}>
              {shared ? <Check size={12} className="mr-1 text-success" /> : <Share2 size={12} className="mr-1 text-slate-400" />}
              {shared ? 'Shared Link' : 'Share ID'}
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="w-full border-t border-slate-100 pt-6 grid grid-cols-2 gap-4 text-left">
          <div className="flex items-center gap-3 bg-slate-50/50 p-3.5 rounded-xl border border-slate-50">
            <div className="p-2 bg-blue-50 text-blue-500 rounded-lg">
              <Calendar size={16} />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Joined Date</span>
              <span className="text-xs font-semibold text-slate-700 mt-0.5">{formattedDate}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-slate-50/50 p-3.5 rounded-xl border border-slate-50">
            <div className="p-2 bg-emerald-50 text-emerald-500 rounded-lg">
              <Shield size={16} />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Account Status</span>
              <span className="text-xs font-semibold text-emerald-600 mt-0.5 flex items-center gap-1">
                Verified
              </span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
