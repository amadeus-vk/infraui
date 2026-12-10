import React, { useEffect, useState } from 'react';
import {
  User,
  Palette,
  Save,
  RotateCcw,
  Check,
  Layers,
  Bug,
  Upload,
  Trash2
} from 'lucide-react';
import {
  DEFAULT_USER_SETTINGS,
  THEME_TINTS,
  saveUserSettings,
  resetUserSettings
} from '../utils/userSettingsManager';
import { NAV_ITEMS } from '../components/Sidebar';
import ToastNotification from '../components/ToastNotification';
import DatabaseSetupWizard from '../components/DatabaseSetupWizard';
import NpmProxySettings from '../components/NpmProxySettings';
import { saveRemoteSettings } from '../utils/apiClient';

const MAX_AVATAR_BYTES = 256 * 1024;

export default function SettingsPage({
  settings,
  onUpdateSettings,
  databaseStatus,
  onDatabaseSetupComplete
}) {
  const [formSettings, setFormSettings] = useState(settings || DEFAULT_USER_SETTINGS);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    if (settings) setFormSettings(settings);
  }, [settings]);

  const showToast = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3500);
  };

  const handleSave = async () => {
    saveUserSettings(formSettings);
    onUpdateSettings(formSettings);

    if (databaseStatus?.configured) {
      try {
        await saveRemoteSettings(formSettings);
        showToast('Settings saved to PostgreSQL and this browser');
        return;
      } catch (error) {
        showToast(`Saved locally; database write failed: ${error.message}`, 'error');
        return;
      }
    }

    showToast('Settings saved in this browser');
  };

  const handleReset = async () => {
    const defaults = resetUserSettings();
    setFormSettings(defaults);
    onUpdateSettings(defaults);

    if (databaseStatus?.configured) {
      try {
        await saveRemoteSettings(defaults);
        showToast('Settings reset in PostgreSQL and this browser', 'info');
        return;
      } catch (error) {
        showToast(`Reset locally; database write failed: ${error.message}`, 'error');
        return;
      }
    }

    showToast('Settings reset to defaults', 'info');
  };

  const updateProfileField = (field, value) => {
    setFormSettings((previous) => ({
      ...previous,
      profile: { ...previous.profile, [field]: value }
    }));
  };

  const updateAppearanceTint = (tintId) => {
    setFormSettings((previous) => ({
      ...previous,
      appearance: { ...previous.appearance, tint: tintId }
    }));
  };

  const toggleNavVisibility = (navId) => {
    setFormSettings((previous) => ({
      ...previous,
      navigation: {
        ...previous.navigation,
        [navId]: previous.navigation[navId] === false
      }
    }));
  };

  const toggleVerboseLogging = () => {
    setFormSettings((previous) => ({
      ...previous,
      appearance: {
        ...previous.appearance,
        verboseLogging: previous.appearance?.verboseLogging !== true
      }
    }));
  };

  const handleAvatarUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Choose an image file', 'error');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      showToast('Avatar images must be smaller than 256 KB', 'error');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      updateProfileField('avatar', String(reader.result || ''));
      showToast('Avatar loaded; save changes to keep it');
    };
    reader.onerror = () => showToast('Could not read the avatar image', 'error');
    reader.readAsDataURL(file);
  };

  const clearAvatar = () => {
    updateProfileField('avatar', '');
  };

  return (
    <>
      <ToastNotification notification={notification} />

      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/40 p-6 rounded-2xl border border-slate-800/80">
          <div>
            <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
              <User className="w-6 h-6 text-sky-400" /> Application Settings
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Configure profile, appearance, navigation, database, and proxy-manager preferences.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-300 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium transition-colors"
            >
              <Save className="w-4 h-4" /> Save Changes
            </button>
          </div>
        </div>

        <div className="space-y-6">
          <DatabaseSetupWizard
            status={databaseStatus}
            onSetupComplete={onDatabaseSetupComplete}
          />
          <NpmProxySettings databaseConfigured={databaseStatus?.configured} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 space-y-5">
            <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              <User className="w-4 h-4 text-sky-400" /> Display Profile
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Display Name</label>
              <input
                type="text"
                value={formSettings.profile.displayName}
                onChange={(event) => updateProfileField('displayName', event.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Email</label>
              <input
                type="email"
                value={formSettings.profile.email}
                onChange={(event) => updateProfileField('email', event.target.value)}
                placeholder="Optional"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2">Local Avatar</label>
              <div className="flex items-center gap-3">
                {formSettings.profile.avatar ? (
                  <img
                    src={formSettings.profile.avatar}
                    alt="Selected avatar"
                    className="w-14 h-14 rounded-xl object-cover border border-slate-700"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl border border-dashed border-slate-700 flex items-center justify-center text-slate-600">
                    <User className="w-6 h-6" />
                  </div>
                )}

                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-300 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>

                {formSettings.profile.avatar && (
                  <button
                    type="button"
                    onClick={clearAvatar}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>
              <p className="text-[10px] text-slate-500 mt-2">Images are converted to browser-local data and are not uploaded.</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
                <Palette className="w-4 h-4 text-sky-400" /> Accent Theme
              </h2>
              <p className="text-xs text-slate-400">Select the accent color used throughout the interface.</p>

              <div className="grid grid-cols-3 gap-3">
                {THEME_TINTS.map((tint) => {
                  const isSelected = formSettings.appearance.tint === tint.id;
                  return (
                    <button
                      key={tint.id}
                      type="button"
                      onClick={() => updateAppearanceTint(tint.id)}
                      className={`p-3 rounded-xl border flex items-center gap-2.5 transition-all text-xs font-medium ${
                        isSelected
                          ? `${tint.borderClass} bg-slate-950/80`
                          : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                      }`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full ${tint.colorClass}`} />
                      <span className="text-slate-200">{tint.name}</span>
                      {isSelected && <Check className={`w-3.5 h-3.5 ml-auto ${tint.textClass}`} />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
                <Bug className="w-4 h-4 text-sky-400" /> Verbose Audit Logging
              </h2>
              <p className="text-xs text-slate-400">
                Include additional diagnostic detail in browser-local audit entries.
              </p>

              <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-200">
                    {formSettings.appearance.verboseLogging ? 'Verbose logging enabled' : 'Standard logging enabled'}
                  </p>
                  <p className="text-[10px] text-slate-400">Audit data never leaves this browser.</p>
                </div>
                <button
                  type="button"
                  onClick={toggleVerboseLogging}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    formSettings.appearance.verboseLogging
                      ? 'bg-sky-600/20 text-sky-400 border border-sky-500/40'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}
                >
                  {formSettings.appearance.verboseLogging ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            </div>

            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
                <Layers className="w-4 h-4 text-sky-400" /> Visible Sections
              </h2>
              <p className="text-xs text-slate-400">Toggle which sections appear in the navigation sidebar.</p>

              <div className="space-y-2">
                {NAV_ITEMS.map((item) => {
                  const isVisible = formSettings.navigation[item.id] !== false;
                  return (
                    <div key={item.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs">
                      <span className="text-slate-200 font-medium">{item.label}</span>
                      <button
                        type="button"
                        onClick={() => toggleNavVisibility(item.id)}
                        className={`px-3 py-1 rounded-lg font-medium transition-all ${
                          isVisible
                            ? 'bg-sky-600/20 text-sky-400 border border-sky-500/30'
                            : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        {isVisible ? 'Visible' : 'Hidden'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
