import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  useSettingsStore,
} from '../../src/store/settingsStore.ts';
import {
  STORAGE_KEYS,
  type StorageLike,
  setStorageBackend,
} from '../../src/store/storage.ts';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe('settingsStore', () => {
  let mem: StorageLike;

  beforeEach(() => {
    mem = createMemoryStorage();
    setStorageBackend(mem);
    useSettingsStore.getState().resetSettings();
  });

  afterEach(() => {
    setStorageBackend(null);
  });

  it('initializes with defaults and persists mutations', () => {
    expect(useSettingsStore.getState().themeMode).toBe(DEFAULT_SETTINGS.themeMode);
    expect(useSettingsStore.getState().soundEnabled).toBe(true);

    expect(useSettingsStore.getState().digitSize).toBe('large');

    useSettingsStore.getState().setThemeMode('dark');
    useSettingsStore.getState().setDigitSize('small');
    useSettingsStore.getState().toggleSound();
    useSettingsStore.getState().toggleRemainingCount();
    useSettingsStore.getState().toggleHighlightSameNumber();
    useSettingsStore.getState().toggleAutoPause();
    useSettingsStore.getState().toggleKeepScreenAwake();
    useSettingsStore.getState().toggleAutoFinishPrompt();

    expect(useSettingsStore.getState()).toMatchObject({
      themeMode: 'dark',
      digitSize: 'small',
      soundEnabled: false,
      showRemainingCount: false,
      highlightSameNumber: false,
      autoPauseOnHidden: false,
      keepScreenAwake: true,
      autoFinishPrompt: false,
    });

    // Reset memory state and rehydrate from persisted storage
    useSettingsStore.setState({ ...DEFAULT_SETTINGS });
    useSettingsStore.getState().hydrateFromStorage();

    expect(useSettingsStore.getState()).toMatchObject({
      themeMode: 'dark',
      digitSize: 'small',
      soundEnabled: false,
      showRemainingCount: false,
      highlightSameNumber: false,
      autoPauseOnHidden: false,
      keepScreenAwake: true,
      autoFinishPrompt: false,
    });
  });

  it('preserves v1 persisted settings while backfilling v2 defaults', () => {
    mem.setItem(
      STORAGE_KEYS.SETTINGS,
      JSON.stringify({
        themeMode: 'light',
        soundEnabled: false,
        showRemainingCount: true,
        highlightSameNumber: false,
        autoPauseOnHidden: true,
      }),
    );

    useSettingsStore.getState().hydrateFromStorage();
    expect(useSettingsStore.getState()).toMatchObject({
      themeMode: 'light',
      digitSize: 'large',
      soundEnabled: false,
      showRemainingCount: true,
      highlightSameNumber: false,
      autoPauseOnHidden: true,
      keepScreenAwake: false,
      autoFinishPrompt: true,
    });
  });
});
