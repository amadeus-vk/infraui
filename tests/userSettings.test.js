import { describe, it, expect, beforeEach } from 'vitest';
import {
  loadUserSettings,
  saveUserSettings,
  resetUserSettings,
  DEFAULT_USER_SETTINGS,
  THEME_TINTS
} from '../src/utils/userSettingsManager';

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

describe('userSettingsManager Suite', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('should return default settings when LocalStorage is empty', () => {
    const settings = loadUserSettings();
    expect(settings.profile.displayName).toBe('Infrastructure Operator');
    expect(settings.appearance.tint).toBe('sky');
    expect(settings.credentials).toBeUndefined();
  });

  it('should support available theme tints', () => {
    expect(THEME_TINTS.length).toBeGreaterThanOrEqual(6);
    expect(THEME_TINTS.map((tint) => tint.id)).toContain('emerald');
  });

  it('should persist modified profile and appearance settings to LocalStorage', () => {
    const customSettings = {
      ...DEFAULT_USER_SETTINGS,
      profile: {
        displayName: 'Platform Engineer',
        email: 'engineer@example.test',
        avatar: 'data:image/png;base64,dGVzdA=='
      },
      appearance: { tint: 'emerald', verboseLogging: true }
    };

    saveUserSettings(customSettings);
    const loaded = loadUserSettings();

    expect(loaded.profile.displayName).toBe('Platform Engineer');
    expect(loaded.profile.avatar).toContain('data:image/png');
    expect(loaded.appearance.tint).toBe('emerald');
    expect(loaded.appearance.verboseLogging).toBe(true);
  });

  it('should reset settings cleanly', () => {
    saveUserSettings({ ...DEFAULT_USER_SETTINGS, appearance: { tint: 'rose' } });
    const reset = resetUserSettings();
    expect(reset.appearance.tint).toBe('sky');
    expect(localStorage.getItem('infraui_user_settings_v1')).toBeNull();
  });
});
