import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  PlugZap,
  ShieldCheck,
  UserRound
} from 'lucide-react';
import {
  initializeDatabaseSetup,
  revealApplicationPassword,
  testDatabaseSetup
} from '../utils/apiClient';

const inputClass =
  'w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500';

export default function DatabaseSetupWizard({ status, onSetupComplete }) {
  const defaults = status?.defaults || {};
  const [form, setForm] = useState({
    host: defaults.host || 'postgres',
    port: defaults.port || 5432,
    database: defaults.database || 'infraui',
    adminUser: defaults.adminUser || 'postgres',
    adminPassword: '',
    applicationUser: defaults.applicationUser || 'infraui_app',
    applicationPassword: ''
  });
  const [testResult, setTestResult] = useState(null);
  const [testError, setTestError] = useState('');
  const [setupResult, setSetupResult] = useState(null);
  const [setupError, setSetupError] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [revealPassword, setRevealPassword] = useState('');
  const [revealedPassword, setRevealedPassword] = useState('');
  const [revealError, setRevealError] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [showApplicationPassword, setShowApplicationPassword] = useState(false);
  const [showRevealedPassword, setShowRevealedPassword] = useState(false);

  useEffect(() => {
    if (!status?.defaults) return;
    setForm((current) => ({
      ...current,
      host: status.defaults.host || current.host,
      port: status.defaults.port || current.port,
      database: status.defaults.database || current.database,
      adminUser: status.defaults.adminUser || current.adminUser,
      applicationUser: status.defaults.applicationUser || current.applicationUser
    }));
  }, [status?.defaults]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setTestResult(null);
    setTestError('');
    setSetupError('');
  };

  const handleTest = async () => {
    setBusyAction('test');
    setTestError('');
    setTestResult(null);
    try {
      const result = await testDatabaseSetup(form);
      setTestResult(result);
    } catch (error) {
      setTestError(error.message);
    } finally {
      setBusyAction('');
    }
  };

  const handleInitialize = async () => {
    setBusyAction('initialize');
    setSetupError('');
    try {
      const result = await initializeDatabaseSetup(form);
      setSetupResult(result);
      setTestResult(null);
      setForm((current) => ({
        ...current,
        adminPassword: '',
        applicationPassword: ''
      }));
      onSetupComplete?.(result);
    } catch (error) {
      setSetupError(error.message);
    } finally {
      setBusyAction('');
    }
  };

  const handleReveal = async () => {
    setBusyAction('reveal');
    setRevealError('');
    setRevealedPassword('');
    try {
      const result = await revealApplicationPassword(revealPassword);
      setRevealedPassword(result.applicationPassword);
      setRevealPassword('');
    } catch (error) {
      setRevealError(error.message);
    } finally {
      setBusyAction('');
    }
  };

  const isConfigured = Boolean(status?.configured || setupResult?.configured);

  return (
    <section className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            <Database className="w-4 h-4 text-sky-400" /> Database Setup Wizard
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Test the admin connection, initialize the schema, and provision the restricted application role.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-full border text-[11px] font-medium ${
            isConfigured
              ? 'border-emerald-700/70 bg-emerald-950/50 text-emerald-400'
              : 'border-amber-700/70 bg-amber-950/50 text-amber-300'
          }`}
        >
          {isConfigured ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
          {isConfigured ? 'Database ready' : 'Setup required'}
        </span>
      </div>

      {!isConfigured && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1">Database host</span>
              <input
                type="text"
                value={form.host}
                onChange={(event) => updateField('host', event.target.value)}
                className={inputClass}
                autoComplete="off"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1">Port</span>
              <input
                type="number"
                min="1"
                max="65535"
                value={form.port}
                onChange={(event) => updateField('port', event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1">Database name</span>
              <input
                type="text"
                value={form.database}
                onChange={(event) => updateField('database', event.target.value)}
                className={inputClass}
                autoComplete="off"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1">DB admin user</span>
              <input
                type="text"
                value={form.adminUser}
                onChange={(event) => updateField('adminUser', event.target.value)}
                className={inputClass}
                autoComplete="username"
              />
            </label>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-slate-300 mb-1">DB admin password</span>
            <div className="relative">
              <input
                type={showAdminPassword ? 'text' : 'password'}
                value={form.adminPassword}
                onChange={(event) => updateField('adminPassword', event.target.value)}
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
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1">Application DB user</span>
              <div className="relative">
                <UserRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={form.applicationUser}
                  onChange={(event) => updateField('applicationUser', event.target.value)}
                  className={`${inputClass} pl-9`}
                  autoComplete="off"
                />
              </div>
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1">Application DB password (optional)</span>
              <div className="relative">
                <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type={showApplicationPassword ? 'text' : 'password'}
                  value={form.applicationPassword}
                  onChange={(event) => updateField('applicationPassword', event.target.value)}
                  placeholder="Generated automatically when blank"
                  className={`${inputClass} pl-9 pr-10`}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowApplicationPassword((visible) => !visible)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  aria-label={showApplicationPassword ? 'Hide application password' : 'Show application password'}
                >
                  {showApplicationPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTest}
              disabled={Boolean(busyAction) || !form.adminPassword}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {busyAction === 'test' ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlugZap className="w-4 h-4 text-sky-400" />}
              Test connection
            </button>
            <button
              type="button"
              onClick={handleInitialize}
              disabled={Boolean(busyAction) || !testResult || !form.adminPassword}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {busyAction === 'initialize' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
              Initialize tables and application user
            </button>
          </div>

          {testResult && (
            <div className="rounded-xl border border-emerald-800/60 bg-emerald-950/30 p-3 text-xs text-emerald-300">
              Connection verified: PostgreSQL {testResult.serverVersion}, database “{testResult.database}”, user “{testResult.username}”.
            </div>
          )}
          {testError && (
            <div className="rounded-xl border border-rose-800/60 bg-rose-950/30 p-3 text-xs text-rose-300">
              {testError}
            </div>
          )}
          {setupError && (
            <div className="rounded-xl border border-rose-800/60 bg-rose-950/30 p-3 text-xs text-rose-300">
              {setupError}
            </div>
          )}
        </div>
      )}

      {setupResult?.tables?.length > 0 && (
        <div className="rounded-xl border border-emerald-800/60 bg-emerald-950/30 p-3">
          <p className="text-xs font-medium text-emerald-300">Initial schema created successfully.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {setupResult.tables.map((table) => (
              <span key={table} className="px-2 py-1 rounded-md bg-slate-950/60 text-[10px] font-mono text-slate-300">
                {table}
              </span>
            ))}
          </div>
        </div>
      )}

      {isConfigured && (
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 space-y-3">
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-medium text-slate-200">
                Application role: <span className="font-mono text-emerald-300">{status?.applicationUser || setupResult?.applicationUser}</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                The application password is encrypted at rest. Enter and verify the DB admin password to reveal it.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                type={showAdminPassword ? 'text' : 'password'}
                value={revealPassword}
                onChange={(event) => {
                  setRevealPassword(event.target.value);
                  setRevealError('');
                }}
                placeholder="DB admin password"
                className={`${inputClass} pr-10`}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowAdminPassword((visible) => !visible)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                aria-label="Show admin password"
              >
                {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button
              type="button"
              onClick={handleReveal}
              disabled={Boolean(busyAction) || !revealPassword}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {busyAction === 'reveal' ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4 text-sky-400" />}
              Verify and reveal
            </button>
          </div>

          {revealedPassword && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-800/60 bg-emerald-950/30 px-3 py-2">
              <code className="flex-1 min-w-0 break-all text-xs text-emerald-300">
                {showRevealedPassword ? revealedPassword : '••••••••••••••••••••••••'}
              </code>
              <button
                type="button"
                onClick={() => setShowRevealedPassword((visible) => !visible)}
                className="text-emerald-400 hover:text-emerald-300"
                aria-label={showRevealedPassword ? 'Hide application password' : 'Show application password'}
              >
                {showRevealedPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          )}
          {revealError && (
            <p className="text-xs text-rose-300">{revealError}</p>
          )}
        </div>
      )}
    </section>
  );
}
