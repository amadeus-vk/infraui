/**
 * Utility for managing user presets, localStorage persistence, and import/export
 */

import defaultServicesPreset from '../../public/presets/default-services.json';
import devToolsPreset from '../../public/presets/dev-tools.json';
import monitoringPreset from '../../public/presets/monitoring.json';

const STORAGE_KEY = 'infraui_internal_services_config_v1';

/** LocalStorage key holding the library of user-saved presets. */
export const SAVED_PRESETS_STORAGE_KEY = 'infraui_internal_services_presets_v1';

/** Prefix used to distinguish saved presets from bundled preset ids in the UI. */
export const SAVED_PRESET_PREFIX = 'saved:';

const SAVED_PRESETS_VERSION = 1;
const MAX_PRESET_NAME_LENGTH = 80;

export const BUNDLED_PRESETS = {
  'default-services': defaultServicesPreset,
  'dev-tools': devToolsPreset,
  'monitoring': monitoringPreset
};

export const PRESET_FILES = [
  { id: 'default-services', name: 'Default Infrastructure', path: '/presets/default-services.json' },
  { id: 'dev-tools', name: 'Developer & CI/CD Suite', path: '/presets/dev-tools.json' },
  { id: 'monitoring', name: 'Observability Stack', path: '/presets/monitoring.json' }
];

/**
 * Deep clone a preset configuration so stored snapshots never share references
 * with the live in-memory config.
 */
function clonePresetConfig(config) {
  return JSON.parse(JSON.stringify(config));
}

function isValidSavedPreset(entry) {
  return Boolean(
    entry &&
    typeof entry.id === 'string' &&
    entry.id &&
    typeof entry.name === 'string' &&
    entry.name.trim() &&
    entry.config &&
    Array.isArray(entry.config.groups)
  );
}

function persistSavedPresets(presets) {
  try {
    localStorage.setItem(
      SAVED_PRESETS_STORAGE_KEY,
      JSON.stringify({ version: SAVED_PRESETS_VERSION, presets })
    );
  } catch (e) {
    const isQuotaError = Boolean(
      e &&
      (e.name === 'QuotaExceededError' ||
        e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        e.code === 22 ||
        e.code === 1014)
    );
    if (isQuotaError) {
      throw new Error(
        'Browser storage is full. Export a preset and delete unused presets, then try again.'
      );
    }
    throw new Error(`Could not save preset: ${e?.message || 'unknown browser storage error'}`);
  }
}

/**
 * Load every user-saved preset from localStorage.
 * Corrupt or unreadable entries are ignored so the portal still boots.
 */
export function loadSavedPresets() {
  try {
    const raw = localStorage.getItem(SAVED_PRESETS_STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    const entries = Array.isArray(parsed) ? parsed : parsed?.presets;
    if (!Array.isArray(entries)) return [];

    return entries.filter(isValidSavedPreset).map((entry) => ({
      id: entry.id,
      name: entry.name,
      createdAt: entry.createdAt || null,
      updatedAt: entry.updatedAt || null,
      config: clonePresetConfig(entry.config)
    }));
  } catch (e) {
    console.error('Error loading saved presets from localStorage:', e);
    return [];
  }
}

/**
 * Save the current configuration as a named preset in the local preset library.
 * Names are unique (case-insensitive); pass `{ overwrite: true }` to replace one.
 */
export function saveNamedPreset(config, name, { overwrite = false } = {}) {
  if (!config || !Array.isArray(config.groups)) {
    throw new Error('Invalid preset format: Missing "groups" array.');
  }

  const trimmedName = String(name ?? '').trim();
  if (!trimmedName) {
    throw new Error('Preset name is required.');
  }
  if (trimmedName.length > MAX_PRESET_NAME_LENGTH) {
    throw new Error(`Preset name must be ${MAX_PRESET_NAME_LENGTH} characters or fewer.`);
  }

  const presets = loadSavedPresets();
  const existingIndex = presets.findIndex(
    (preset) => preset.name.toLowerCase() === trimmedName.toLowerCase()
  );

  if (existingIndex !== -1 && !overwrite) {
    throw new Error(`A saved preset named "${trimmedName}" already exists.`);
  }

  const now = new Date().toISOString();
  const id =
    existingIndex !== -1
      ? presets[existingIndex].id
      : `saved-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const snapshot = clonePresetConfig(config);
  snapshot.id = id;
  snapshot.name = trimmedName;

  const entry = {
    id,
    name: trimmedName,
    createdAt: existingIndex !== -1 ? presets[existingIndex].createdAt || now : now,
    updatedAt: now,
    config: snapshot
  };

  if (existingIndex !== -1) {
    presets[existingIndex] = entry;
  } else {
    presets.push(entry);
  }

  persistSavedPresets(presets);
  return entry;
}

/**
 * Fetch a single saved preset by id.
 */
export function getSavedPreset(presetId) {
  return loadSavedPresets().find((preset) => preset.id === presetId) || null;
}

/**
 * Delete a saved preset. Returns true when a preset was removed.
 */
export function deleteSavedPreset(presetId) {
  const presets = loadSavedPresets();
  const remaining = presets.filter((preset) => preset.id !== presetId);
  if (remaining.length === presets.length) return false;

  persistSavedPresets(remaining);
  return true;
}

/**
 * Load current configuration from localStorage or return default JSON preset
 */
export async function loadConfig() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed && Array.isArray(parsed.groups)) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Error loading config from localStorage:', e);
  }

  // Fallback to default preset
  return await loadPresetFromFile('default-services');
}

/**
 * Save configuration to localStorage
 */
export function saveConfig(config) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (e) {
    console.error('Error saving config to localStorage:', e);
  }
}

/**
 * Load a preset JSON file or fall back to bundled preset object
 */
export async function loadPresetFromFile(presetNameOrPath) {
  const cleanId = presetNameOrPath.replace(/^.*\/|\.json$/g, '');
  const bundled = BUNDLED_PRESETS[cleanId] || defaultServicesPreset;

  try {
    const urlPath = `/presets/${cleanId}.json`;
    const response = await fetch(urlPath);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const text = await response.text();
    if (text.trim().startsWith('<')) {
      throw new Error('Server returned HTML fallback page instead of JSON');
    }

    const parsed = JSON.parse(text);
    if (parsed && Array.isArray(parsed.groups)) {
      return parsed;
    }
    return bundled;
  } catch (err) {
    console.info(`Using bundled preset object for ${cleanId}:`, err.message);
    return bundled;
  }
}

/**
 * Export configuration as downloadable JSON file
 */
export function exportPresetAsJSON(config, filename = 'infraui-services-preset.json') {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(config, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', filename);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

/**
 * Import and validate JSON configuration file content
 */
export function validateAndParseImportedJSON(jsonString) {
  try {
    const parsed = JSON.parse(jsonString);
    if (!parsed || !Array.isArray(parsed.groups)) {
      throw new Error('Invalid preset format: Missing "groups" array.');
    }
    return parsed;
  } catch (err) {
    throw new Error(`JSON Import Error: ${err.message}`);
  }
}

/**
 * Reset localStorage and load fresh default preset
 */
export async function resetConfigToDefault() {
  localStorage.removeItem(STORAGE_KEY);
  return await loadPresetFromFile('default-services');
}
