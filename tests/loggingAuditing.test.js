import { describe, it, expect, beforeEach } from 'vitest';
import {
  loadLogs,
  addLogEntry,
  clearLogs,
  INITIAL_LOGS
} from '../src/utils/loggingManager';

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

describe('loggingManager Suite', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('should start with an empty local log when storage is empty', () => {
    expect(loadLogs()).toEqual([]);
  });

  it('should prepend new log entry correctly', () => {
    const updated = addLogEntry('WARN', 'Storage Warning', 'Browser storage is nearly full');
    expect(updated[0].action).toBe('Storage Warning');
    expect(updated[0].level).toBe('WARN');
    expect(updated[0].userId).toBe('local-user');
  });

  it('should clear logs back to the initial set', () => {
    addLogEntry('ERROR', 'Test Error', 'Details');
    const reset = clearLogs();
    expect(reset).toEqual(INITIAL_LOGS);
  });
});
