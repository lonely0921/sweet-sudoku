import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type AudioContextLike,
  setAudioContextFactory,
  soundEngine,
} from '../../src/audio/sound.ts';
import { useSettingsStore } from '../../src/store/settingsStore.ts';
import { type StorageLike, setStorageBackend } from '../../src/store/storage.ts';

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

function createMockAudioContext() {
  const startSpy = vi.fn();
  const stopSpy = vi.fn();
  const createOscillator = vi.fn(() => ({
    type: 'sine' as OscillatorType,
    frequency: {
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
    connect: vi.fn(),
    start: startSpy,
    stop: stopSpy,
  }));
  const createGain = vi.fn(() => ({
    gain: {
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
    connect: vi.fn(),
  }));

  const ctx: AudioContextLike = {
    state: 'running',
    currentTime: 0,
    destination: {},
    resume: vi.fn(async () => {}),
    createOscillator,
    createGain,
  };

  return { ctx, createOscillator, startSpy };
}

describe('soundEngine', () => {
  beforeEach(() => {
    setStorageBackend(createMemoryStorage());
    useSettingsStore.getState().resetSettings();
  });

  afterEach(() => {
    setAudioContextFactory(null);
    setStorageBackend(null);
  });

  it('is a safe no-op when AudioContext is unavailable', () => {
    setAudioContextFactory(() => null);
    expect(() => {
      soundEngine.unlockAudio();
      soundEngine.playTap();
      soundEngine.playDigit(5);
      soundEngine.playNote();
      soundEngine.playErase();
      soundEngine.playConflict();
      soundEngine.playUnitComplete();
      soundEngine.playCheckClean();
      soundEngine.playVictory();
    }).not.toThrow();
  });

  it('emits no tones when soundEnabled is false', () => {
    const mock = createMockAudioContext();
    setAudioContextFactory(() => mock.ctx);
    useSettingsStore.getState().setSoundEnabled(false);

    soundEngine.playDigit(1);
    soundEngine.playUnitComplete();
    soundEngine.playVictory();

    expect(mock.createOscillator).not.toHaveBeenCalled();
  });

  it('synthesizes Web Audio tones when soundEnabled is true', () => {
    const mock = createMockAudioContext();
    setAudioContextFactory(() => mock.ctx);
    useSettingsStore.getState().setSoundEnabled(true);

    soundEngine.playDigit(4);
    expect(mock.createOscillator).toHaveBeenCalledTimes(1);
    expect(mock.startSpy).toHaveBeenCalledTimes(1);

    soundEngine.playVictory();
    expect(mock.createOscillator).toHaveBeenCalledTimes(6); // 1 + 5 arpeggio notes
  });
});
