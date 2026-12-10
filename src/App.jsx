import React, { useEffect, useState } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import InternalServicesPage from './pages/InternalServicesPage';
import AboutUsPage from './pages/AboutUsPage';
import ProfilePage from './pages/ProfilePage';
import LoggingAuditingPage from './pages/LoggingAuditingPage';
import SettingsPage from './pages/SettingsPage';
import { loadUserSettings, saveUserSettings } from './utils/userSettingsManager';
import { getRemoteSettings, getSetupStatus } from './utils/apiClient';

export default function App() {
  const [activeTab, setActiveTab] = useState('internal-services');
  const [userSettings, setUserSettings] = useState(() => loadUserSettings());
  const [databaseStatus, setDatabaseStatus] = useState({
    configured: false,
    databaseReachable: false,
    applicationReady: false
  });

  useEffect(() => {
    let cancelled = false;

    async function loadBackendState() {
      const localSettings = loadUserSettings();
      setUserSettings(localSettings);

      try {
        const status = await getSetupStatus();
        if (cancelled) return;
        setDatabaseStatus(status);

        if (status.configured) {
          const remote = await getRemoteSettings();
          if (cancelled) return;

          const merged = {
            profile: { ...localSettings.profile, ...(remote.settings?.profile || {}) },
            appearance: { ...localSettings.appearance, ...(remote.settings?.appearance || {}) },
            navigation: { ...localSettings.navigation, ...(remote.settings?.navigation || {}) }
          };
          saveUserSettings(merged);
          setUserSettings(merged);
        }
      } catch (error) {
        console.info('Backend settings are not available yet:', error.message);
      }
    }

    loadBackendState();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleDatabaseSetupComplete = (result) => {
    setDatabaseStatus((current) => ({
      ...current,
      ...result,
      configured: true,
      applicationReady: true,
      databaseReachable: true
    }));
  };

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
        return (
          <SettingsPage
            settings={userSettings}
            onUpdateSettings={setUserSettings}
            databaseStatus={databaseStatus}
            onDatabaseSetupComplete={handleDatabaseSetupComplete}
          />
        );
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
