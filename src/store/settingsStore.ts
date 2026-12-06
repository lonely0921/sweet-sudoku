import { create } from 'zustand';
import { STORAGE_KEYS, readStorage, writeStorage } from './storage.ts';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface SettingsData {
  themeMode: ThemeMode;
  soundEnabled: boolean;
  showRemainingCount: boolean;
  highlightSameNumber: boolean;
  autoPauseOnHidden: boolean;
}

export interface SettingsState extends SettingsData {
  setThemeMode: (mode: ThemeMode) => void;
  toggleSound: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  toggleRemainingCount: () => void;
  toggleHighlightSameNumber: () => void;
  toggleAutoPause: () => void;
  hydrateFromStorage: () => void;
  resetSettings: () => void;
}

export const DEFAULT_SETTINGS: SettingsData = {
  themeMode: 'system',
  soundEnabled: true,
  showRemainingCount: true,
  highlightSameNumber: true,
  autoPauseOnHidden: true,
};

function isValidThemeMode(val: unknown): val is ThemeMode {
  return val === 'system' || val === 'light' || val === 'dark';
}

function isValidSettingsData(val: unknown): val is SettingsData {
  if (typeof val !== 'object' || val === null) return false;
  const obj = val as Partial<SettingsData>;
  return (
    isValidThemeMode(obj.themeMode) &&
    typeof obj.soundEnabled === 'boolean' &&
    typeof obj.showRemainingCount === 'boolean' &&
    typeof obj.highlightSameNumber === 'boolean' &&
    typeof obj.autoPauseOnHidden === 'boolean'
  );
}

function loadSettings(): SettingsData {
  return readStorage(STORAGE_KEYS.SETTINGS, { ...DEFAULT_SETTINGS }, isValidSettingsData);
}

function persistSettings(state: SettingsData): void {
  writeStorage<SettingsData>(STORAGE_KEYS.SETTINGS, {
    themeMode: state.themeMode,
    soundEnabled: state.soundEnabled,
    showRemainingCount: state.showRemainingCount,
    highlightSameNumber: state.highlightSameNumber,
    autoPauseOnHidden: state.autoPauseOnHidden,
  });
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...loadSettings(),

  setThemeMode: (themeMode) => {
    set({ themeMode });
    persistSettings(get());
  },

  toggleSound: () => {
    set((s) => ({ soundEnabled: !s.soundEnabled }));
    persistSettings(get());
  },

  setSoundEnabled: (soundEnabled) => {
    set({ soundEnabled });
    persistSettings(get());
  },

  toggleRemainingCount: () => {
    set((s) => ({ showRemainingCount: !s.showRemainingCount }));
    persistSettings(get());
  },

  toggleHighlightSameNumber: () => {
    set((s) => ({ highlightSameNumber: !s.highlightSameNumber }));
    persistSettings(get());
  },

  toggleAutoPause: () => {
    set((s) => ({ autoPauseOnHidden: !s.autoPauseOnHidden }));
    persistSettings(get());
  },

  hydrateFromStorage: () => {
    set(loadSettings());
  },

  resetSettings: () => {
    set({ ...DEFAULT_SETTINGS });
    persistSettings(DEFAULT_SETTINGS);
  },
}));
