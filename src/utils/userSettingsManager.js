/**
 * Browser-local profile, appearance, navigation, and logging preferences.
 *
 * Infra UI intentionally keeps this state in localStorage. No credentials or
 * service secrets are stored by the application.
 */

export const STORAGE_KEY = 'infraui_user_settings_v1';

export const THEME_TINTS = [
  {
    id: 'sky',
    name: 'Sky Blue',
    colorClass: 'bg-sky-500',
    textClass: 'text-sky-400',
    borderClass: 'border-sky-500/40',
    bgLight: 'bg-sky-950/60',
    bgActive: 'bg-sky-600/10',
    bgBtn: 'bg-sky-600 hover:bg-sky-500',
    ring: 'focus:ring-sky-500',
    badgeBg: 'bg-sky-950',
    badgeText: 'text-sky-400',
    badgeBorder: 'border-sky-800/60'
  },
  {
    id: 'emerald',
    name: 'Emerald Green',
    colorClass: 'bg-emerald-500',
    textClass: 'text-emerald-400',
    borderClass: 'border-emerald-500/40',
    bgLight: 'bg-emerald-950/60',
    bgActive: 'bg-emerald-600/10',
    bgBtn: 'bg-emerald-600 hover:bg-emerald-500',
    ring: 'focus:ring-emerald-500',
    badgeBg: 'bg-emerald-950',
    badgeText: 'text-emerald-400',
    badgeBorder: 'border-emerald-800/60'
  },
  {
    id: 'indigo',
    name: 'Indigo Night',
    colorClass: 'bg-indigo-500',
    textClass: 'text-indigo-400',
    borderClass: 'border-indigo-500/40',
    bgLight: 'bg-indigo-950/60',
    bgActive: 'bg-indigo-600/10',
    bgBtn: 'bg-indigo-600 hover:bg-indigo-500',
    ring: 'focus:ring-indigo-500',
    badgeBg: 'bg-indigo-950',
    badgeText: 'text-indigo-400',
    badgeBorder: 'border-indigo-800/60'
  },
  {
    id: 'violet',
    name: 'Violet Purple',
    colorClass: 'bg-violet-500',
    textClass: 'text-violet-400',
    borderClass: 'border-violet-500/40',
    bgLight: 'bg-violet-950/60',
    bgActive: 'bg-violet-600/10',
    bgBtn: 'bg-violet-600 hover:bg-violet-500',
    ring: 'focus:ring-violet-500',
    badgeBg: 'bg-violet-950',
    badgeText: 'text-violet-400',
    badgeBorder: 'border-violet-800/60'
  },
  {
    id: 'amber',
    name: 'Amber Gold',
    colorClass: 'bg-amber-500',
    textClass: 'text-amber-400',
    borderClass: 'border-amber-500/40',
    bgLight: 'bg-amber-950/60',
    bgActive: 'bg-amber-600/10',
    bgBtn: 'bg-amber-600 hover:bg-amber-500',
    ring: 'focus:ring-amber-500',
    badgeBg: 'bg-amber-950',
    badgeText: 'text-amber-400',
    badgeBorder: 'border-amber-800/60'
  },
  {
    id: 'rose',
    name: 'Rose Red',
    colorClass: 'bg-rose-500',
    textClass: 'text-rose-400',
    borderClass: 'border-rose-500/40',
    bgLight: 'bg-rose-950/60',
    bgActive: 'bg-rose-600/10',
    bgBtn: 'bg-rose-600 hover:bg-rose-500',
    ring: 'focus:ring-rose-500',
    badgeBg: 'bg-rose-950',
    badgeText: 'text-rose-400',
    badgeBorder: 'border-rose-800/60'
  }
];

export const DEFAULT_USER_SETTINGS = {
  profile: {
    displayName: 'Infrastructure Operator',
    email: '',
    avatar: ''
  },
  appearance: {
    tint: 'sky',
    verboseLogging: false
  },
  navigation: {
    'internal-services': true,
    'about-us': true,
    'profile': true,
    'logging': true,
    'settings': true
  }
};

export function getTintClasses(tintId = 'sky') {
  return THEME_TINTS.find((tint) => tint.id === tintId) || THEME_TINTS[0];
}

export function loadUserSettings() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return DEFAULT_USER_SETTINGS;

    const parsed = JSON.parse(stored);
    return {
      profile: { ...DEFAULT_USER_SETTINGS.profile, ...(parsed.profile || {}) },
      appearance: { ...DEFAULT_USER_SETTINGS.appearance, ...(parsed.appearance || {}) },
      navigation: { ...DEFAULT_USER_SETTINGS.navigation, ...(parsed.navigation || {}) }
    };
  } catch (error) {
    console.error('Error reading user settings from localStorage:', error);
    return DEFAULT_USER_SETTINGS;
  }
}

export function saveUserSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error('Error saving user settings to localStorage:', error);
  }
}

export function resetUserSettings() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Error resetting user settings:', error);
  }
  return DEFAULT_USER_SETTINGS;
}
