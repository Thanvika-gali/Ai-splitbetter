import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { StatCard } from '../components/StatCard';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { calculateBalances } from '../lib/balance';
import { 
  ArrowDownRight, 
  ArrowUpRight, 
  Wallet, 
  Layers, 
  Copy, 
  Check, 
  Share2, 
  Plus,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  Receipt,
  UserPlus,
  Activity as ActivityIcon
} from 'lucide-react';

interface DashboardProps {
  setCurrentScreen: (screen: string) => void;
  setSelectedGroupId: (id: string | null) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ setCurrentScreen, setSelectedGroupId }) => {
  const { user, groups, activities, getGroupDetails } = useApp();
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const [stats, setStats] = useState({
    owe: 0,
    owed: 0,
    net: 0,
    activeGroups: 0,
  });
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    computeDashboardStats();
  }, [groups]);

  const computeDashboardStats = async () => {
    if (!user) return;
    setLoadingStats(true);
    
    let totalOwe = 0;
    let totalOwed = 0;
    let activeGroupsCount = groups.length;

    try {
      // Loop through all groups and calculate balances
      for (const group of groups) {
        const details = await getGroupDetails(group.id);
        const balances = calculateBalances(details.members, details.expenses, details.settlements);
        const myBalance = balances[user.id]?.net || 0;

        if (myBalance < 0) {
          totalOwe += Math.abs(myBalance);
        } else {
          totalOwed += myBalance;
        }
      }

      setStats({
        owe: totalOwe,
        owed: totalOwed,
        net: totalOwed - totalOwe,
        activeGroups: activeGroupsCount,
      });
    } catch (err) {
      console.error('Failed to compute dashboard stats:', err);
    } finally {
      setLoadingStats(false);
    }
  };

  const handleCopyId = () => {
    if (user?.expense_id) {
      navigator.clipboard.writeText(user.expense_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShareId = () => {
    if (user?.expense_id) {
      const shareText = `Add me on SplitBetter! My Expense ID is ${user.expense_id}`;
      if (navigator.share) {
        navigator.share({
          title: 'SplitBetter Expense ID',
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

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'expense_added':
        return <Receipt size={16} className="text-blue-500" />;
      case 'settlement_completed':
        return <Wallet size={16} className="text-emerald-500" />;
      case 'receipt_uploaded':
        return <Receipt size={16} className="text-violet-500" />;
      case 'group_joined':
        return <UserPlus size={16} className="text-amber-500" />;
      default:
        return <Layers size={16} className="text-slate-500" />;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'expense_added': return 'bg-blue-50 border-blue-100';
      case 'settlement_completed': return 'bg-emerald-50 border-emerald-100';
      case 'receipt_uploaded': return 'bg-violet-50 border-violet-100';
      case 'group_joined': return 'bg-amber-50 border-amber-100';
      default: return 'bg-slate-50 border-slate-100';
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-3 duration-300">
      
      {/* Hero Welcome Card */}
      <div className="relative overflow-hidden rounded-3xl bg-white border border-slate-100 p-6 sm:p-8 shadow-premium flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
        {/* Abstract vector dots background */}
        <div className="absolute right-0 top-0 w-48 h-full grid-bg opacity-40 mask-image-[linear-gradient(to_left,white,transparent)] pointer-events-none" />
        
        <div className="flex items-center gap-4 relative z-10">
          <Avatar name={user?.name || 'User'} url={user?.avatar_url} size="xl" className="shadow-sm border-2 border-white" />
          <div className="flex flex-col text-left">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-800 m-0">
              Welcome back, {user?.name} 👋
            </h1>
            <div className="flex items-center gap-2 mt-1 bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1 w-fit">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Expense ID:</span>
              <code className="text-xs font-bold text-slate-700 tracking-wider">{user?.expense_id}</code>
            </div>
          </div>
        </div>

        <div className="flex gap-2 relative z-10 w-full sm:w-auto">
          <Button 
            variant="secondary" 
            size="md" 
            className="flex-1 sm:flex-initial font-semibold text-xs border-slate-200/80"
            onClick={handleCopyId}
          >
            {copied ? <Check size={14} className="mr-1 text-success" /> : <Copy size={14} className="mr-1 text-slate-400" />}
            {copied ? 'Copied' : 'Copy ID'}
          </Button>
          <Button 
            variant="secondary" 
            size="md" 
            className="flex-1 sm:flex-initial font-semibold text-xs border-slate-200/80"
            onClick={handleShareId}
          >
            {shared ? <Check size={14} className="mr-1 text-success" /> : <Share2 size={14} className="mr-1 text-slate-400" />}
            {shared ? 'Copied Share Link' : 'Share ID'}
          </Button>
        </div>
      </div>

      {/* Grid of statistics cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loadingStats ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-[90px] bg-white border border-slate-100 rounded-2xl animate-pulse shadow-premium p-5 flex items-center justify-between">
              <div className="flex flex-col gap-2">
                <div className="w-16 h-3 bg-slate-100 rounded" />
                <div className="w-24 h-6 bg-slate-200 rounded" />
              </div>
              <div className="w-10 h-10 bg-slate-100 rounded-xl" />
            </div>
          ))
        ) : (
          <>
            <StatCard
              label="You owe"
              amount={stats.owe}
              type="owe"
              icon={<ArrowDownRight size={20} />}
            />
            <StatCard
              label="You are owed"
              amount={stats.owed}
              type="owed"
              icon={<ArrowUpRight size={20} />}
            />
            <StatCard
              label="Net balance"
              amount={stats.net}
              type="net"
              icon={<Wallet size={20} />}
            />
            <StatCard
              label="Active groups"
              amount={stats.activeGroups}
              type="neutral"
              icon={<Layers size={20} />}
            />
          </>
        )}
      </div>

      {/* Main Content Grid: Groups + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Columns: Active Groups Summary */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-slate-800 tracking-tight">Active Groups</h3>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs font-semibold text-primary hover:text-primary-hover"
              onClick={() => setCurrentScreen('groups')}
            >
              View All <ArrowRight size={14} className="ml-1" />
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {groups.length === 0 ? (
              <div className="col-span-2 bg-white rounded-2xl border border-slate-100 p-8 text-center flex flex-col items-center gap-3 shadow-premium">
                <div className="p-3 bg-slate-50 text-slate-400 rounded-2xl">
                  <Layers size={24} />
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-slate-700">No active groups</span>
                  <span className="text-xs text-slate-400 mt-0.5">Create a group to start splitting bills with friends.</span>
                </div>
                <Button variant="primary" size="sm" className="mt-2 font-semibold" onClick={() => setCurrentScreen('groups')}>
                  <Plus size={14} className="mr-1" /> Create Group
                </Button>
              </div>
            ) : (
              groups.slice(0, 4).map((group) => {
                const isOwed = (group.net_balance ?? 0) >= 0;
                
                return (
                  <div
                    key={group.id}
                    onClick={() => {
                      setSelectedGroupId(group.id);
                      setCurrentScreen('group_details');
                    }}
                    className="bg-white rounded-2xl border border-slate-100 hover:border-slate-200/80 p-5 shadow-premium hover:-translate-y-0.5 transition-all duration-300 cursor-pointer flex flex-col justify-between gap-4 text-left"
                  >
                    <div>
                      <h4 className="font-bold text-slate-800 truncate">{group.name}</h4>
                      {group.description && (
                        <p className="text-xs text-slate-400 mt-1 line-clamp-1">{group.description}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-50 pt-3.5 mt-1">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Net Status</span>
                        <span className={`text-sm font-semibold mt-0.5 flex items-center gap-1 ${
                          group.net_balance === 0 
                            ? 'text-slate-500' 
                            : isOwed 
                              ? 'text-success' 
                              : 'text-danger'
                        }`}>
                          {group.net_balance === 0 ? (
                            'Settled Up'
                          ) : (
                            <>
                              {isOwed ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                              {isOwed ? 'Owed' : 'Owe'} ${Math.abs(group.net_balance ?? 0).toFixed(2)}
                            </>
                          )}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Expenses</span>
                        <span className="block text-sm font-semibold text-slate-700 mt-0.5">
                          ${(group.total_expenses ?? 0).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right 1 Column: Activity Feed */}
        <div className="flex flex-col gap-4">
          <h3 className="text-lg font-bold text-slate-800 tracking-tight text-left">Recent Activity</h3>
          
          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-premium flex flex-col gap-4 max-h-[350px] overflow-y-auto grow">
            {activities.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 gap-2 text-center my-auto">
                <span className="text-slate-300"><ActivityIcon size={32} /></span>
                <span className="text-sm font-medium text-slate-400">No activity yet</span>
              </div>
            ) : (
              <div className="relative border-l border-slate-100 pl-4 space-y-4 text-left">
                {activities.slice(0, 10).map((activity) => (
                  <div key={activity.id} className="relative group">
                    {/* Circle marker */}
                    <div className={`absolute -left-[25px] top-1 p-1 rounded-full border bg-white shrink-0 ${getActivityColor(activity.type)}`}>
                      {getActivityIcon(activity.type)}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-semibold text-slate-700 leading-tight">
                        {activity.description}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium mt-1">
                        {new Date(activity.created_at).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
