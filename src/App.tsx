import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { AuthScreen } from './screens/AuthScreen';
import { Dashboard } from './screens/Dashboard';
import { Groups } from './screens/Groups';
import { GroupDetails } from './screens/GroupDetails';
import { Friends } from './screens/Friends';
import { Profile } from './screens/Profile';
import { Settings } from './screens/Settings';

const AppContent: React.FC = () => {
  const { user, loading } = useApp();
  const [currentScreen, setCurrentScreen] = useState<string>('dashboard');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen bg-customBg flex flex-col items-center justify-center gap-4">
        <svg className="animate-spin h-10 w-10 text-primary" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <span className="text-sm font-semibold text-slate-500 uppercase tracking-widest animate-pulse">
          SplitBetter
        </span>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  // Handle page routing
  const renderScreen = () => {
    switch (currentScreen) {
      case 'dashboard':
        return (
          <Dashboard 
            setCurrentScreen={setCurrentScreen} 
            setSelectedGroupId={setSelectedGroupId} 
          />
        );
      case 'groups':
        return (
          <Groups 
            setCurrentScreen={setCurrentScreen} 
            setSelectedGroupId={setSelectedGroupId} 
          />
        );
      case 'group_details':
        return selectedGroupId ? (
          <GroupDetails 
            groupId={selectedGroupId} 
            onBack={() => {
              setSelectedGroupId(null);
              setCurrentScreen('groups');
            }} 
          />
        ) : (
          <Groups 
            setCurrentScreen={setCurrentScreen} 
            setSelectedGroupId={setSelectedGroupId} 
          />
        );
      case 'friends':
        return <Friends />;
      case 'profile':
        return <Profile />;
      case 'settings':
        return <Settings />;
      default:
        return (
          <Dashboard 
            setCurrentScreen={setCurrentScreen} 
            setSelectedGroupId={setSelectedGroupId} 
          />
        );
    }
  };

  return (
    <Layout currentScreen={currentScreen} setCurrentScreen={setCurrentScreen}>
      {renderScreen()}
    </Layout>
  );
};

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
