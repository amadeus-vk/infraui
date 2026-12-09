import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  saveConfig,
  validateAndParseImportedJSON,
  loadSavedPresets,
  saveNamedPreset,
  deleteSavedPreset,
  getSavedPreset,
  SAVED_PRESETS_STORAGE_KEY,
  PRESET_FILES
} from '../src/utils/presetManager';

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

describe('presetManager Utility Suite', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('should list all available preset file references', () => {
    expect(PRESET_FILES).toHaveLength(3);
    expect(PRESET_FILES.map((preset) => preset.id)).toEqual([
      'default-services',
      'dev-tools',
      'monitoring'
    ]);
  });

  it('should validate and parse valid JSON preset strings', () => {
    const validJson = JSON.stringify({
      id: 'test-preset',
      name: 'Test Infrastructure',
      groups: [
        {
          id: 'group-1',
          title: 'Core Tools',
          services: [
            { id: 'srv-1', name: 'Container Manager', url: 'http://localhost:9000' }
          ]
        }
      ]
    });

    const parsed = validateAndParseImportedJSON(validJson);
    expect(parsed.id).toBe('test-preset');
    expect(parsed.groups).toHaveLength(1);
    expect(parsed.groups[0].services[0].name).toBe('Container Manager');
  });

  it('should throw error when importing invalid JSON format without groups', () => {
    const invalidJson = JSON.stringify({ id: 'bad-preset', name: 'Bad' });
    expect(() => validateAndParseImportedJSON(invalidJson)).toThrow(
      'JSON Import Error: Invalid preset format: Missing "groups" array.'
    );
  });

  it('should persist configuration to LocalStorage correctly', () => {
    const mockConfig = {
      id: 'custom-1',
      groups: [{ id: 'g1', title: 'Test Group', services: [] }]
    };

    saveConfig(mockConfig);
    const stored = localStorage.getItem('infraui_internal_services_config_v1');
    expect(stored).not.toBeNull();
    expect(JSON.parse(stored)).toEqual(mockConfig);
  });
});

describe('saved preset library', () => {
  const buildConfig = (title = 'Core', serviceName = 'Container Manager') => ({
    id: 'custom-layout',
    name: 'Working Layout',
    groups: [
      {
        id: 'group-1',
        title,
        services: [{ id: 'srv-1', name: serviceName, url: 'http://localhost:9000' }]
      }
    ]
  });

  beforeEach(() => {
    localStorage.clear();
  });

  it('should store multiple named presets', () => {
    saveNamedPreset(buildConfig('Core'), 'Home Lab');
    saveNamedPreset(buildConfig('Edge'), 'Edge Nodes');

    const presets = loadSavedPresets();
    expect(presets).toHaveLength(2);
    expect(presets.map((preset) => preset.name)).toEqual(['Home Lab', 'Edge Nodes']);
    expect(presets[0].config.groups[0].title).toBe('Core');
    expect(presets[1].config.groups[0].title).toBe('Edge');
    expect(presets[0].id).not.toBe(presets[1].id);
  });

  it('should keep a snapshot instead of a live reference to the config', () => {
    const config = buildConfig('Original');
    saveNamedPreset(config, 'Snapshot');

    config.groups[0].title = 'Changed after saving';

    expect(loadSavedPresets()[0].config.groups[0].title).toBe('Original');
  });

  it('should reject duplicate names unless overwrite is requested', () => {
    const first = saveNamedPreset(buildConfig('v1'), 'Shared Name');
    expect(() => saveNamedPreset(buildConfig('v2'), 'shared name')).toThrow(/already exists/i);

    const updated = saveNamedPreset(buildConfig('v2'), 'Shared Name', { overwrite: true });
    const presets = loadSavedPresets();

    expect(presets).toHaveLength(1);
    expect(updated.id).toBe(first.id);
    expect(presets[0].config.groups[0].title).toBe('v2');
  });

  it('should delete a saved preset and report whether it existed', () => {
    const saved = saveNamedPreset(buildConfig(), 'Temporary');

    expect(deleteSavedPreset(saved.id)).toBe(true);
    expect(deleteSavedPreset(saved.id)).toBe(false);
    expect(loadSavedPresets()).toHaveLength(0);
  });

  it('should fetch a single saved preset by id', () => {
    const saved = saveNamedPreset(buildConfig(), 'Lookup');

    expect(getSavedPreset(saved.id)?.name).toBe('Lookup');
    expect(getSavedPreset('does-not-exist')).toBeNull();
  });

  it('should validate preset names and config shape', () => {
    expect(() => saveNamedPreset(buildConfig(), '   ')).toThrow(/name is required/i);
    expect(() => saveNamedPreset({ id: 'broken' }, 'Broken')).toThrow(
      'Invalid preset format: Missing "groups" array.'
    );
  });

  it('should recover from corrupt preset storage', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem(SAVED_PRESETS_STORAGE_KEY, '{not-json');

    expect(loadSavedPresets()).toEqual([]);
    consoleSpy.mockRestore();
  });

  it('should report a clear error when browser storage is full', () => {
    const originalSetItem = localStorage.setItem;
    localStorage.setItem = () => {
      const error = new Error('quota exceeded');
      error.name = 'QuotaExceededError';
      throw error;
    };

    expect(() => saveNamedPreset(buildConfig(), 'Too Big')).toThrow(/storage is full/i);

    localStorage.setItem = originalSetItem;
  });
});
