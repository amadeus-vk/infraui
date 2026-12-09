import { describe, it, expect, beforeEach } from 'vitest';
import { addLogEntry, clearLogs } from '../src/utils/loggingManager';
import versionData from '../src/version.json';

const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => { store[key] = value.toString(); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; }
  };
})();

Object.defineProperty(global, 'localStorage', {
  value: localStorageMock,
  writable: true
});

describe('groupCreationAndLogging Suite', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('should include current gitCommit in log entries', () => {
    const logs = addLogEntry('SUCCESS', 'Group Created', 'Created a service group');
    expect(logs[0].gitCommit).toBeDefined();
    expect(logs[0].gitCommit).toBe(versionData.gitCommit);
  });

  it('should clear logs cleanly', () => {
    addLogEntry('INFO', 'Test Action', 'Test Details');
    const reset = clearLogs();
    expect(reset).toEqual([]);
  });
});
