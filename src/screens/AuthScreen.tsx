import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Sparkles, Mail, Lock, User as UserIcon, AlertCircle } from 'lucide-react';

export const AuthScreen: React.FC = () => {
  const { signUp, logIn, backendMode, toggleBackendMode, isSupabaseConfigured } = useApp();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!email.trim() || !password.trim()) {
      setError('Please fill in all fields.');
      return;
    }
    if (isSignUp && !name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const res = await signUp(email, password, name);
        if (!res.success) {
          setError(res.error || 'Failed to sign up.');
        }
      } else {
        const res = await logIn(email, password);
        if (!res.success) {
          setError(res.error || 'Invalid email or password.');
        }
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await logIn('chinni@example.com', 'password');
      if (!res.success) {
        setError(res.error || 'Demo login failed.');
      }
    } catch (err) {
      setError('Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-customBg flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden select-none">
      
      {/* Light background gradients for a premium feel */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-blue-400/5 rounded-full blur-[100px] -translate-y-1/2 pointer-events-none animate-pulse-subtle" />
      <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-emerald-400/5 rounded-full blur-[120px] translate-y-1/3 pointer-events-none animate-pulse-subtle" />

      {/* Main Card Wrapper */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-white shadow-md shadow-blue-500/10 mb-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <Sparkles size={24} />
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-800 font-sans">
            SplitBetter
          </h2>
          <p className="mt-2.5 text-sm font-medium text-slate-400 max-w-xs">
            Split bills with friends using unique IDs. Minimal luxury expense splitting.
          </p>
        </div>

        {/* Input Card */}
        <div className="bg-white py-8 px-4 border border-slate-100 shadow-premium sm:rounded-3xl sm:px-10 animate-in fade-in slide-in-from-bottom-8 duration-500">
          
          {/* Mode Switcher */}
          <div className="flex border border-slate-100 p-1 bg-slate-50/50 rounded-xl mb-6">
            <button
              onClick={() => { setIsSignUp(false); setError(''); }}
              className={`w-1/2 py-2 text-xs font-semibold rounded-lg transition-all ${
                !isSignUp 
                  ? 'bg-white text-slate-800 shadow-sm border border-slate-100'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              Log In
            </button>
            <button
              onClick={() => { setIsSignUp(true); setError(''); }}
              className={`w-1/2 py-2 text-xs font-semibold rounded-lg transition-all ${
                isSignUp 
                  ? 'bg-white text-slate-800 shadow-sm border border-slate-100'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-100 text-danger text-xs font-medium flex gap-2.5 items-start">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            {isSignUp && (
              <Input
                label="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Chinni Chow"
                icon={<UserIcon size={16} />}
                autoComplete="name"
                disabled={loading}
              />
            )}

            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              icon={<Mail size={16} />}
              autoComplete="email"
              disabled={loading}
            />

            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              icon={<Lock size={16} />}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              disabled={loading}
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full font-semibold mt-6 py-3"
              loading={loading}
            >
              {isSignUp ? 'Create SplitBetter Account' : 'Log In to SplitBetter'}
            </Button>
          </form>

          {/* Seed demo account button (for ease of testing / mock database preview) */}
          <div className="mt-5 pt-5 border-t border-slate-100 flex flex-col gap-3">
            <div className="relative flex justify-center text-xs">
              <span className="px-2 bg-white text-slate-400 font-medium">Or play in demo sandbox</span>
            </div>
            
            <Button
              type="button"
              variant="secondary"
              className="w-full font-semibold border-dashed py-3 hover:bg-blue-50/20 hover:border-blue-200"
              onClick={handleDemoLogin}
              disabled={loading}
            >
              Test with Demo Profile (Chinni 👋)
            </Button>
          </div>

        </div>

        {/* Backend toggle display (Mock vs Supabase) */}
        <div className="mt-8 text-center flex flex-col items-center gap-2">
          <div className="flex items-center gap-1.5 bg-white border border-slate-100 p-1.5 rounded-full px-3.5 shadow-sm">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Database:</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              backendMode === 'supabase'
                ? 'bg-emerald-50 text-success'
                : 'bg-blue-50 text-primary'
            }`}>
              {backendMode === 'supabase' ? 'Supabase DB' : 'Local Mock Storage'}
            </span>
          </div>
          
          {backendMode === 'mock' && isSupabaseConfigured && (
            <button
              onClick={() => toggleBackendMode('supabase')}
              className="text-[10px] font-semibold text-primary hover:underline"
            >
              Switch to Live Supabase DB
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
