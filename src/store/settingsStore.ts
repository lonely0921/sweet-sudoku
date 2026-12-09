import { create } from 'zustand';
import { STORAGE_KEYS, readStorage, writeStorage } from './storage.ts';

export type ThemeMode = 'system' | 'light' | 'dark';
export type DigitSize = 'small' | 'medium' | 'large';

export interface SettingsData {
  themeMode: ThemeMode;
  digitSize: DigitSize;
  soundEnabled: boolean;
  showRemainingCount: boolean;
  highlightSameNumber: boolean;
  autoPauseOnHidden: boolean;
  keepScreenAwake: boolean;
  autoFinishPrompt: boolean;
}

export interface SettingsState extends SettingsData {
  setThemeMode: (mode: ThemeMode) => void;
  setDigitSize: (size: DigitSize) => void;
  toggleSound: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  toggleRemainingCount: () => void;
  toggleHighlightSameNumber: () => void;
  toggleAutoPause: () => void;
  toggleKeepScreenAwake: () => void;
  toggleAutoFinishPrompt: () => void;
  hydrateFromStorage: () => void;
  resetSettings: () => void;
}

export const DEFAULT_SETTINGS: SettingsData = {
  themeMode: 'system',
  digitSize: 'large',
  soundEnabled: true,
  showRemainingCount: true,
  highlightSameNumber: true,
  autoPauseOnHidden: true,
  keepScreenAwake: false,
  autoFinishPrompt: true,
};

function isValidThemeMode(val: unknown): val is ThemeMode {
  return val === 'system' || val === 'light' || val === 'dark';
}

function isValidDigitSize(val: unknown): val is DigitSize {
  return val === 'small' || val === 'medium' || val === 'large';
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function loadSettings(): SettingsData {
  const raw = readStorage<Record<string, unknown>>(
    STORAGE_KEYS.SETTINGS,
    {},
    isPlainObject,
  );
  return {
    themeMode: isValidThemeMode(raw.themeMode) ? raw.themeMode : DEFAULT_SETTINGS.themeMode,
    digitSize: isValidDigitSize(raw.digitSize) ? raw.digitSize : DEFAULT_SETTINGS.digitSize,
    soundEnabled:
      typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
    showRemainingCount:
      typeof raw.showRemainingCount === 'boolean'
        ? raw.showRemainingCount
        : DEFAULT_SETTINGS.showRemainingCount,
    highlightSameNumber:
      typeof raw.highlightSameNumber === 'boolean'
        ? raw.highlightSameNumber
        : DEFAULT_SETTINGS.highlightSameNumber,
    autoPauseOnHidden:
      typeof raw.autoPauseOnHidden === 'boolean'
        ? raw.autoPauseOnHidden
        : DEFAULT_SETTINGS.autoPauseOnHidden,
    keepScreenAwake:
      typeof raw.keepScreenAwake === 'boolean'
        ? raw.keepScreenAwake
        : DEFAULT_SETTINGS.keepScreenAwake,
    autoFinishPrompt:
      typeof raw.autoFinishPrompt === 'boolean'
        ? raw.autoFinishPrompt
        : DEFAULT_SETTINGS.autoFinishPrompt,
  };
}

function persistSettings(state: SettingsData): void {
  writeStorage<SettingsData>(STORAGE_KEYS.SETTINGS, {
    themeMode: state.themeMode,
    digitSize: state.digitSize,
    soundEnabled: state.soundEnabled,
    showRemainingCount: state.showRemainingCount,
    highlightSameNumber: state.highlightSameNumber,
    autoPauseOnHidden: state.autoPauseOnHidden,
    keepScreenAwake: state.keepScreenAwake,
    autoFinishPrompt: state.autoFinishPrompt,
  });
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...loadSettings(),

  setThemeMode: (themeMode) => {
    set({ themeMode });
    persistSettings(get());
  },

  setDigitSize: (digitSize) => {
    set({ digitSize });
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

  toggleKeepScreenAwake: () => {
    set((s) => ({ keepScreenAwake: !s.keepScreenAwake }));
    persistSettings(get());
  },

  toggleAutoFinishPrompt: () => {
    set((s) => ({ autoFinishPrompt: !s.autoFinishPrompt }));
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
