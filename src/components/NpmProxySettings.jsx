import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  PlugZap,
  Save,
  Server,
  ShieldCheck
} from 'lucide-react';
import {
  getNpmProxySettings,
  saveNpmProxySettings,
  testNpmProxyConnection,
  verifyAdminPassword
} from '../utils/apiClient';

const inputClass =
  'w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500';

export default function NpmProxySettings({ databaseConfigured, onNotify }) {
  const [address, setAddress] = useState('');
  const [apiToken, setApiToken] = useState('');
  const [apiTokenMasked, setApiTokenMasked] = useState('');
  const [hasApiToken, setHasApiToken] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminVerified, setAdminVerified] = useState(false);
  const [showApiToken, setShowApiToken] = useState(false);
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [busyAction, setBusyAction] = useState('');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');

  const loadConfiguration = async () => {
    try {
      const configuration = await getNpmProxySettings();
      setAddress(configuration.address || '');
      setApiTokenMasked(configuration.apiTokenMasked || '');
      setHasApiToken(Boolean(configuration.hasApiToken));
    } catch (loadError) {
      setError(loadError.message);
    }
  };

  useEffect(() => {
    if (databaseConfigured) loadConfiguration();
  }, [databaseConfigured]);

  const ensureAdminSession = async () => {
    if (adminVerified) return;
    if (!adminPassword) {
      throw new Error('Enter the DB admin password to authorize this operation.');
    }
    await verifyAdminPassword(adminPassword);
    setAdminVerified(true);
  };

  const handleVerify = async () => {
    setBusyAction('verify');
    setError('');
    setResult('');
    try {
      await verifyAdminPassword(adminPassword);
      setAdminVerified(true);
      setResult('Database-admin password verified. Protected proxy operations are unlocked for this browser session.');
      setAdminPassword('');
    } catch (verifyError) {
      setAdminVerified(false);
      setError(verifyError.message);
    } finally {
      setBusyAction('');
    }
  };

  const handleTest = async () => {
    setBusyAction('test');
    setError('');
    setResult('');
    try {
      await ensureAdminSession();
      const response = await testNpmProxyConnection({ address, apiToken });
      setResult(`Connection successful. The proxy manager returned ${response.hostCount} host${response.hostCount === 1 ? '' : 's'}.`);
    } catch (testError) {
      if (testError.status === 401) setAdminVerified(false);
      setError(testError.message);
    } finally {
      setBusyAction('');
    }
  };

  const handleSave = async () => {
    setBusyAction('save');
    setError('');
    setResult('');
    try {
      await ensureAdminSession();
      await saveNpmProxySettings({ address, apiToken });
      setApiToken('');
      await loadConfiguration();
      setResult('NPM Proxy Manager settings saved. The API token is encrypted at rest.');
    } catch (saveError) {
      if (saveError.status === 401) setAdminVerified(false);
      setError(saveError.message);
    } finally {
      setBusyAction('');
    }
  };

  if (!databaseConfigured) {
    return (
      <section className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
          <Server className="w-4 h-4 text-sky-400" /> NPM Proxy Manager
        </h2>
        <p className="text-xs text-slate-400 mt-2">
          Complete the database setup wizard before configuring proxy-manager credentials.
        </p>
      </section>
    );
  }

  return (
    <section className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 space-y-4">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            <Server className="w-4 h-4 text-sky-400" /> NPM Proxy Manager
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Connect a user-configured proxy manager and discover its published services.
          </p>
        </div>
        <span className={`inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-full border text-[11px] font-medium ${
          hasApiToken
            ? 'border-emerald-700/70 bg-emerald-950/50 text-emerald-400'
            : 'border-slate-700 bg-slate-900 text-slate-400'
        }`}>
          {hasApiToken ? <CheckCircle2 className="w-3.5 h-3.5" /> : <PlugZap className="w-3.5 h-3.5" />}
          {hasApiToken ? 'Token saved' : 'Not configured'}
        </span>
      </div>

      <label className="block">
        <span className="block text-xs font-medium text-slate-300 mb-1">Proxy manager address</span>
        <input
          type="url"
          value={address}
          onChange={(event) => {
            setAddress(event.target.value);
            setResult('');
            setError('');
          }}
          placeholder="http://proxy-manager:81"
          className={inputClass}
          autoComplete="url"
        />
      </label>

      <label className="block">
        <span className="block text-xs font-medium text-slate-300 mb-1">API token</span>
        <div className="relative">
          <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type={showApiToken ? 'text' : 'password'}
            value={apiToken}
            onChange={(event) => setApiToken(event.target.value)}
            placeholder={hasApiToken ? `Saved token: ${apiTokenMasked} (leave blank to keep)` : 'Paste the API token'}
            className={`${inputClass} pl-9 pr-10`}
            autoComplete="off"
          />
          <button
            type="button"
            onClick={() => setShowApiToken((visible) => !visible)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
            aria-label={showApiToken ? 'Hide API token' : 'Show API token'}
          >
            {showApiToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <p className="text-[10px] text-slate-500 mt-1">The token is encrypted before it is written to PostgreSQL and is never returned to the browser.</p>
      </label>

      <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3 space-y-3">
        <div className="flex items-start gap-2">
          <ShieldCheck className={`w-4 h-4 mt-0.5 shrink-0 ${adminVerified ? 'text-emerald-400' : 'text-slate-500'}`} />
          <div className="flex-1">
            <p className="text-xs font-medium text-slate-200">
              {adminVerified ? 'Admin verification active' : 'Verify the DB admin password'}
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              Proxy credentials and host discovery are protected by a short-lived HttpOnly session.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <input
              type={showAdminPassword ? 'text' : 'password'}
              value={adminPassword}
              onChange={(event) => setAdminPassword(event.target.value)}
              placeholder="DB admin password"
              className={`${inputClass} pr-10`}
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowAdminPassword((visible) => !visible)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              aria-label={showAdminPassword ? 'Hide admin password' : 'Show admin password'}
            >
              {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <button
            type="button"
            onClick={handleVerify}
            disabled={Boolean(busyAction) || !adminPassword}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {busyAction === 'verify' ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4 text-sky-400" />}
            Verify
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleTest}
          disabled={Boolean(busyAction) || !address}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {busyAction === 'test' ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlugZap className="w-4 h-4 text-sky-400" />}
          Test connection
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={Boolean(busyAction) || !address}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {busyAction === 'save' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save encrypted settings
        </button>
      </div>

      {result && (
        <div className="rounded-xl border border-emerald-800/60 bg-emerald-950/30 p-3 text-xs text-emerald-300">
          {result}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-800/60 bg-rose-950/30 p-3 text-xs text-rose-300">
          {error}
        </div>
      )}
    </section>
  );
}
