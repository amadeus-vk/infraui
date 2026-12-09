/**
 * Browser-local action and audit log management.
 *
 * Logs are deliberately kept in the browser. The public build has no backend
 * collector and never transmits audit data or credentials.
 */

import versionData from '../version.js';

export const LOGS_STORAGE_KEY = 'infraui_action_logs_v1';
export const LOGS_UPDATED_EVENT = 'infraui-audit-log-updated';

export const INITIAL_LOGS = [];

export function loadLogs() {
  try {
    if (typeof localStorage === 'undefined') return INITIAL_LOGS;

    const stored = localStorage.getItem(LOGS_STORAGE_KEY);
    if (!stored) return INITIAL_LOGS;

    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : INITIAL_LOGS;
  } catch (error) {
    console.error('Error loading audit logs:', error);
    return INITIAL_LOGS;
  }
}

export function saveLogs(logs) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
    }
    if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(new CustomEvent(LOGS_UPDATED_EVENT, { detail: logs }));
    }
  } catch (error) {
    console.error('Error saving audit logs:', error);
  }
}

export function addLogEntry(level = 'INFO', action = '', details = '', userId = 'local-user') {
  const newEntry = {
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    gitCommit: versionData.gitCommit || 'local',
    level,
    action,
    details: typeof details === 'object' ? JSON.stringify(details) : details,
    userId
  };

  const updated = [newEntry, ...loadLogs()];
  saveLogs(updated);
  return updated;
}

export function clearLogs() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(LOGS_STORAGE_KEY);
    }
    if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(new CustomEvent(LOGS_UPDATED_EVENT, { detail: INITIAL_LOGS }));
    }
  } catch (error) {
    console.error('Error clearing audit logs:', error);
  }
  return INITIAL_LOGS;
}

export function exportLogsAsJSON(logs) {
  const data = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(logs, null, 2))}`;
  const anchor = document.createElement('a');
  anchor.href = data;
  anchor.download = `infraui-audit-log-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}
