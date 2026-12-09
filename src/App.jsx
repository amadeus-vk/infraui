import React, { useEffect, useState } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import InternalServicesPage from './pages/InternalServicesPage';
import AboutUsPage from './pages/AboutUsPage';
import ProfilePage from './pages/ProfilePage';
import LoggingAuditingPage from './pages/LoggingAuditingPage';
import SettingsPage from './pages/SettingsPage';
import { loadUserSettings } from './utils/userSettingsManager';

export default function App() {
  const [activeTab, setActiveTab] = useState('internal-services');
  const [userSettings, setUserSettings] = useState(() => loadUserSettings());

  useEffect(() => {
    setUserSettings(loadUserSettings());
  }, []);

  const currentTint = userSettings?.appearance?.tint || 'sky';

  const renderActivePage = () => {
    switch (activeTab) {
      case 'about-us':
        return <AboutUsPage />;
      case 'profile':
        return <ProfilePage settings={userSettings} />;
      case 'logging':
        return <LoggingAuditingPage settings={userSettings} />;
      case 'settings':
        return <SettingsPage settings={userSettings} onUpdateSettings={setUserSettings} />;
      case 'internal-services':
      default:
        return <InternalServicesPage settings={userSettings} />;
    }
  };

  return (
    <div
      data-tint={currentTint}
      className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans transition-colors duration-200"
    >
      <Header settings={userSettings} onOpenSettings={() => setActiveTab('settings')} />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} settings={userSettings} />

        <main className="flex-1 overflow-y-auto p-6 md:p-8 max-w-7xl mx-auto w-full">
          {renderActivePage()}
        </main>
      </div>
    </div>
  );
}
