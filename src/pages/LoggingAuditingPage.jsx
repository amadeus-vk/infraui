import React, { useState, useEffect } from 'react';
import {
  FileText,
  Search,
  Filter,
  Download,
  Trash2,
  RefreshCw,
  PlusCircle,
  Info,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  GitCommit,
  Calendar
} from 'lucide-react';
import {
  loadLogs,
  addLogEntry,
  clearLogs,
  exportLogsAsJSON,
  LOGS_UPDATED_EVENT
} from '../utils/loggingManager';
import versionData from '../version.js';

import ToastNotification from '../components/ToastNotification';

export default function LoggingAuditingPage({ settings }) {
  const [logs, setLogs] = useState(loadLogs());
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [notification, setNotification] = useState(null);

  const showToast = (msg, type = 'info') => {
    setNotification({ message: msg, type });
    setTimeout(() => setNotification(null), 3500);
  };

  useEffect(() => {
    const handleLogUpdate = (e) => {
      if (e.detail) {
        setLogs(e.detail);
      } else {
        setLogs(loadLogs());
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener(LOGS_UPDATED_EVENT, handleLogUpdate);
      window.addEventListener('storage', handleLogUpdate);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener(LOGS_UPDATED_EVENT, handleLogUpdate);
        window.removeEventListener('storage', handleLogUpdate);
      }
    };
  }, []);

  const handleAddTestLog = () => {
    const updated = addLogEntry(
      'SUCCESS',
      'Manual Test Audit Event',
      `Triggered manual test log entry from Logging & Auditing section.`,
      settings?.profile?.email || 'local-user'
    );
    setLogs(updated);
    showToast('Logged test audit event with current Git commit', 'success');
  };

  const handleRefresh = () => {
    const fresh = loadLogs();
    setLogs(fresh);
    showToast('Refreshed audit logs from storage');
  };

  const handleClear = () => {
    const reset = clearLogs();
    setLogs(reset);
    showToast('Cleared custom action logs', 'info');
  };

  const handleExport = () => {
    exportLogsAsJSON(logs);
    showToast('Exported audit logs to JSON file', 'success');
  };

  // Filter logs
  const filteredLogs = logs.filter((log) => {
    const matchesLevel = levelFilter === 'ALL' || log.level === levelFilter;
    if (!matchesLevel) return false;

    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      log.action.toLowerCase().includes(q) ||
      log.details.toLowerCase().includes(q) ||
      (log.userId && log.userId.toLowerCase().includes(q)) ||
      (log.gitCommit && log.gitCommit.toLowerCase().includes(q))
    );
  });

  const getLevelBadge = (level) => {
    switch (level) {
      case 'SUCCESS':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-emerald-950 text-emerald-400 border border-emerald-800/80">
            <CheckCircle2 className="w-3 h-3" /> SUCCESS
          </span>
        );
      case 'WARN':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-amber-950 text-amber-400 border border-amber-800/80">
            <AlertTriangle className="w-3 h-3" /> WARN
          </span>
        );
      case 'ERROR':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-rose-950 text-rose-400 border border-rose-800/80">
            <XCircle className="w-3 h-3" /> ERROR
          </span>
        );
      case 'INFO':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-sky-950 text-sky-400 border border-sky-800/80">
            <Info className="w-3 h-3" /> INFO
          </span>
        );
    }
  };

  return (
    <>
      <ToastNotification notification={notification} />

      <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/40 p-6 rounded-2xl border border-slate-800/80">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-sky-950 text-sky-400 border border-sky-800/60 text-xs font-mono font-medium flex items-center gap-1">
              <GitCommit className="w-3.5 h-3.5" /> Commit: {versionData.gitCommit}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-slate-400 border border-slate-800 text-xs font-mono flex items-center gap-1">
              <Calendar className="w-3 h-3 text-slate-500" /> Build: {versionData.buildTime ? new Date(versionData.buildTime).toLocaleString() : 'Live'}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <FileText className="w-6 h-6 text-sky-400" /> Logging & Audit Dashboard
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Browser-local activity history with build metadata for lightweight operational auditing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAddTestLog}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5 text-sky-400" />
            Log Test Event
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-emerald-400 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export Audit JSON
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter logs by action, message, commit, or user..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        {/* Level filter & buttons */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-300">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>Level:</span>
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="bg-transparent text-xs font-mono font-medium focus:outline-none cursor-pointer"
            >
              <option value="ALL">ALL</option>
              <option value="SUCCESS">SUCCESS</option>
              <option value="INFO">INFO</option>
              <option value="WARN">WARN</option>
              <option value="ERROR">ERROR</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700"
            title="Refresh Logs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleClear}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-amber-400 rounded-xl border border-slate-700"
            title="Clear Custom Logs"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Git Commit</th>
                <th className="py-3 px-4">Level</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Details / Message</th>
                <th className="py-3 px-4">User</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-900/80 transition-colors">
                  <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap flex items-center gap-1.5">
                    <Clock className="w-3 h-3 text-slate-500" />
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-slate-950 text-sky-400 border border-slate-800">
                      #{log.gitCommit || versionData.gitCommit}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {getLevelBadge(log.level)}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-200 whitespace-nowrap">
                    {log.action}
                  </td>
                  <td className="py-3 px-4 text-slate-300">
                    {log.details}
                  </td>
                  <td className="py-3 px-4 font-mono text-sky-400 whitespace-nowrap">
                    {log.userId || 'local-user'}
                  </td>
                </tr>
              ))}

              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-500 text-xs">
                    No log entries match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    </>
  );
}
