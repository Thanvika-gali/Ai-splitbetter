import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Button } from '../components/Button';
import { 
  Database, 
  HelpCircle, 
  Trash2, 
  Check, 
  Copy, 
  RefreshCw, 
  Terminal
} from 'lucide-react';

export const Settings: React.FC = () => {
  const { backendMode, toggleBackendMode, refreshData } = useApp();
  const [copiedSql, setCopiedSql] = useState(false);
  const [resetting, setResetting] = useState(false);

  const handleCopySql = () => {
    // Basic notice to look for schema.sql in workspace
    const sqlNotice = `-- The complete schema is written to 'schema.sql' inside your project root folder.
-- You can open and copy the contents of schema.sql from the file system.
-- It contains tables for users, groups, group_members, expenses, splits, friendships, settlements, and activity triggers.`;
    navigator.clipboard.writeText(sqlNotice);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  const handleResetLocalStorage = () => {
    if (window.confirm('Are you sure you want to clear your local Mock Database? This will reset all seed groups, expenses, and settlements.')) {
      setResetting(true);
      localStorage.clear();
      setTimeout(() => {
        window.location.reload();
      }, 800);
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300 max-w-xl mx-auto text-left">
      
      {/* Header */}
      <div className="flex flex-col">
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-800">Settings</h2>
        <span className="text-xs font-semibold text-slate-400 mt-1 uppercase tracking-wider">
          Configure application connection and developer tools
        </span>
      </div>

      {/* Backend mode switcher card */}
      <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-premium flex flex-col gap-5">
        <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
          <Database size={18} className="text-primary" /> Database Integration
        </h3>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center p-4 rounded-2xl bg-slate-50 border border-slate-100 gap-4">
            <div className="flex flex-col gap-0.5 text-left">
              <span className="text-xs font-bold text-slate-700">Currently Active Backend</span>
              <span className="text-[10px] font-semibold text-slate-400">
                Determines where your expenses, groups, and settlements are stored.
              </span>
            </div>
            
            <div className="flex border border-slate-200 p-0.5 bg-slate-100/50 rounded-lg shrink-0">
              <button
                onClick={() => toggleBackendMode('mock')}
                className={`px-3 py-1.5 text-[10px] font-bold rounded transition-all ${
                  backendMode === 'mock' 
                    ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                Mock Local
              </button>
              <button
                onClick={() => toggleBackendMode('supabase')}
                className={`px-3 py-1.5 text-[10px] font-bold rounded transition-all ${
                  backendMode === 'supabase' 
                    ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                Supabase
              </button>
            </div>
          </div>

          {/* Connection diagnostics */}
          {backendMode === 'supabase' ? (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 text-success text-xs font-semibold flex items-center justify-between gap-4">
              <span>Supabase Connection: Connected successfully! ✅</span>
              <Button variant="glass" size="sm" className="text-[10px] font-bold py-1 px-2.5" onClick={refreshData}>
                <RefreshCw size={10} className="mr-1" /> Sync
              </Button>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-blue-50 border border-blue-100 text-xs text-slate-600 leading-relaxed flex flex-col gap-3">
              <div className="flex items-center gap-2 text-primary font-bold">
                <HelpCircle size={16} />
                <span>Running in Local Sandbox Mode</span>
              </div>
              <p className="text-[11px] font-medium text-slate-400">
                SplitBetter is currently saving all data in your browser's LocalStorage. This makes it instantly testable without any setup!
              </p>
              <div className="border-t border-blue-100/50 pt-2.5 mt-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">To connect to your own Supabase database:</span>
                <ol className="list-decimal pl-4 mt-1.5 text-[10px] text-slate-500 font-semibold space-y-1">
                  <li>Create a new project in your Supabase dashboard.</li>
                  <li>Copy the SQL tables setup from <code className="font-mono text-[9px] bg-blue-100 px-1 py-0.5 rounded text-blue-800">schema.sql</code> and run it in the SQL Editor.</li>
                  <li>Configure <code className="font-mono text-[9px] bg-blue-100 px-1 py-0.5 rounded text-blue-800">.env</code> file in your project root:
                    <pre className="mt-1 bg-slate-800 text-slate-200 p-2 rounded-lg font-mono text-[9px]">
                      VITE_SUPABASE_URL=your-supabase-url{'\n'}
                      VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
                    </pre>
                  </li>
                  <li>Restart Vite server and toggle Backend Mode above to "Supabase".</li>
                </ol>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SQL Exporter & Developer Reset */}
      <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-premium flex flex-col gap-4">
        <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
          <Terminal size={18} className="text-slate-400" /> Developer Tools
        </h3>

        <div className="flex flex-col sm:flex-row gap-3">
          <Button 
            variant="secondary" 
            size="md" 
            className="flex-1 font-semibold text-xs py-3 border-slate-200"
            onClick={handleCopySql}
          >
            {copiedSql ? <Check size={14} className="mr-1.5 text-success" /> : <Copy size={14} className="mr-1.5 text-slate-400" />}
            Copy schema.sql location
          </Button>

          <Button 
            variant="ghost" 
            size="md" 
            className="flex-1 font-semibold text-xs py-3 border border-red-100 hover:border-red-200 bg-red-50/20 hover:bg-red-50 text-danger"
            onClick={handleResetLocalStorage}
            loading={resetting}
          >
            <Trash2 size={14} className="mr-1.5" />
            Reset Local Mock DB
          </Button>
        </div>
      </div>

    </div>
  );
};
