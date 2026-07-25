import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { Input } from './Input';
import { 
  LayoutDashboard, 
  Users, 
  UserPlus, 
  Activity as ActivityIcon, 
  User as UserIcon, 
  Settings as SettingsIcon,
  Search,
  Bell,
  LogOut,
  Copy,
  Check,
  Sparkles,
  X
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  currentScreen: string;
  setCurrentScreen: (screen: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, currentScreen, setCurrentScreen }) => {
  const { user, logOut, searchUserByExpenseId, sendFriendRequest } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<any | null>(null);
  const [searching, setSearching] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [friendRequestStatus, setFriendRequestStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleCopyId = () => {
    if (user?.expense_id) {
      navigator.clipboard.writeText(user.expense_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearching(true);
    setSearchResult(null);
    setFriendRequestStatus('idle');
    setErrorMessage('');
    setShowSearchModal(true);

    try {
      const result = await searchUserByExpenseId(searchQuery);
      setSearchResult(result);
      if (!result) {
        setErrorMessage('No user found with this Expense ID.');
      }
    } catch (err) {
      setErrorMessage('An error occurred during search.');
    } finally {
      setSearching(false);
    }
  };

  const handleAddFriend = async () => {
    if (!searchResult) return;
    setFriendRequestStatus('loading');
    
    const res = await sendFriendRequest(searchResult.expense_id);
    if (res.success) {
      setFriendRequestStatus('success');
      setSearchQuery('');
    } else {
      setFriendRequestStatus('error');
      setErrorMessage(res.error || 'Failed to send request.');
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    { id: 'groups', label: 'Groups', icon: <Users size={18} /> },
    { id: 'friends', label: 'Friends', icon: <UserPlus size={18} /> },
    { id: 'activity', label: 'Activity', icon: <ActivityIcon size={18} /> },
    { id: 'profile', label: 'Profile', icon: <UserIcon size={18} /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon size={18} /> },
  ];

  return (
    <div className="min-h-screen bg-customBg flex flex-col font-sans select-none antialiased">
      {/* Top Navbar */}
      <header className="glass-navbar sticky top-0 z-40 w-full shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Logo */}
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentScreen('dashboard')}>
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white shadow-sm shadow-blue-500/20">
              <Sparkles size={16} />
            </div>
            <span className="font-semibold text-lg tracking-tight text-slate-800 font-sans">
              SplitBetter
            </span>
          </div>

          {/* Center: Search Users */}
          <form onSubmit={handleSearch} className="max-w-md w-full relative hidden sm:block">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users by Expense ID (e.g. EXP-8X92K)"
              icon={<Search size={16} />}
              className="py-2.5 rounded-full"
            />
          </form>

          {/* Right: Notifications, Avatar, Logout */}
          <div className="flex items-center gap-3">
            {/* Search trigger on mobile */}
            <button 
              onClick={() => setShowSearchModal(true)} 
              className="p-2.5 rounded-full hover:bg-slate-100/80 text-slate-500 sm:hidden transition-colors"
            >
              <Search size={18} />
            </button>

            {/* Notification Bell */}
            <button className="p-2.5 rounded-full hover:bg-slate-100/80 text-slate-500 relative transition-colors">
              <Bell size={18} />
              <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-danger rounded-full" />
            </button>

            {/* Profile Avatar */}
            <div className="flex items-center gap-2 pl-1.5 cursor-pointer" onClick={() => setCurrentScreen('profile')}>
              <Avatar name={user?.name || 'User'} url={user?.avatar_url} size="sm" />
              <div className="hidden lg:flex flex-col text-left">
                <span className="text-sm font-semibold text-slate-700 leading-none">{user?.name}</span>
                <span className="text-[10px] text-slate-400 font-medium leading-none mt-1">{user?.expense_id}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-7xl w-full mx-auto px-0 sm:px-6 lg:px-8 flex grow relative">
        
        {/* Desktop Sidebar (hidden on mobile) */}
        <aside className="w-64 shrink-0 hidden md:flex flex-col py-6 sticky top-16 h-[calc(100vh-4rem)] justify-between border-r border-slate-100 pr-6">
          <nav className="flex flex-col gap-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setCurrentScreen(item.id)}
                className={`w-full flex items-center gap-3.5 px-4 py-3 text-sm font-medium rounded-xl transition-all ${
                  currentScreen === item.id
                    ? 'bg-primary text-white shadow-sm shadow-blue-500/10'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/60'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>

          {/* Sidebar Footer Profile Details */}
          <div className="flex flex-col gap-3 bg-white p-4 rounded-2xl border border-slate-100 shadow-premium">
            <div className="flex items-center gap-3">
              <Avatar name={user?.name || 'User'} url={user?.avatar_url} size="md" />
              <div className="flex flex-col text-left truncate min-w-0">
                <span className="text-sm font-bold text-slate-800 truncate">{user?.name}</span>
                <span className="text-xs text-slate-400 font-medium">{user?.expense_id}</span>
              </div>
            </div>
            
            <div className="flex gap-2">
              <Button 
                variant="secondary" 
                size="sm" 
                className="w-full text-xs font-semibold py-2" 
                onClick={handleCopyId}
              >
                {copied ? <Check size={12} className="mr-1 text-success" /> : <Copy size={12} className="mr-1" />}
                Copy ID
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                className="hover:bg-red-50 hover:text-danger text-xs font-semibold"
                onClick={logOut}
              >
                <LogOut size={13} className="mr-1" />
                Logout
              </Button>
            </div>
          </div>
        </aside>

        {/* Content Wrapper */}
        <main className="grow px-4 sm:px-0 py-6 md:pl-6 pb-24 md:pb-6 overflow-x-hidden">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 bg-white/90 backdrop-blur-lg border-t border-slate-200/80 px-4 py-2 flex justify-around items-center z-40 shadow-lg">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setCurrentScreen(item.id)}
            className={`flex flex-col items-center gap-1 p-2 text-xs font-medium transition-colors ${
              currentScreen === item.id
                ? 'text-primary'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            {item.icon}
            <span className="text-[10px]">{item.label}</span>
          </button>
        ))}
      </div>

      {/* Search Modal */}
      {showSearchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/35 backdrop-blur-[2px]" onClick={() => setShowSearchModal(false)} />
          
          <div className="relative w-full max-w-sm bg-white rounded-2xl border border-slate-100 shadow-premium-lg p-5 flex flex-col gap-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-800">User Search</h3>
              <button 
                onClick={() => setShowSearchModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Mobile search input field inside modal */}
            <form onSubmit={handleSearch} className="sm:hidden relative">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Enter Expense ID"
                icon={<Search size={14} />}
                className="py-2 text-xs"
              />
            </form>

            {searching ? (
              <div className="flex flex-col items-center justify-center py-8 gap-2">
                <svg className="animate-spin h-6 w-6 text-primary" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span className="text-xs text-slate-400">Searching user database...</span>
              </div>
            ) : searchResult ? (
              <div className="flex flex-col items-center gap-4 py-4 text-center">
                <Avatar name={searchResult.name} url={searchResult.avatar_url} size="xl" />
                <div className="flex flex-col">
                  <span className="font-bold text-slate-800 text-lg">{searchResult.name}</span>
                  <span className="text-xs text-slate-400 font-semibold uppercase mt-0.5 tracking-wider">
                    {searchResult.expense_id}
                  </span>
                </div>
                
                {friendRequestStatus === 'success' ? (
                  <div className="w-full p-2.5 rounded-xl bg-emerald-50 text-emerald-600 text-xs font-semibold flex items-center justify-center gap-1.5">
                    <Check size={14} /> Friend request sent successfully!
                  </div>
                ) : friendRequestStatus === 'error' ? (
                  <div className="flex flex-col w-full gap-2">
                    <div className="w-full p-2.5 rounded-xl bg-red-50 text-danger text-xs font-medium">
                      {errorMessage}
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => setSearchResult(null)}>
                      Search Again
                    </Button>
                  </div>
                ) : (
                  <Button 
                    variant="primary" 
                    size="md" 
                    className="w-full font-semibold"
                    onClick={handleAddFriend}
                    loading={friendRequestStatus === 'loading'}
                  >
                    Add Friend Request
                  </Button>
                )}
              </div>
            ) : (
              errorMessage && (
                <div className="text-center py-6 flex flex-col gap-2">
                  <span className="text-sm text-slate-500 font-medium">{errorMessage}</span>
                  <span className="text-xs text-slate-400">Ensure the Expense ID matches the format (e.g. EXP-8X92K)</span>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};
