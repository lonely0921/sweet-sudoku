import { useSettingsStore } from '../store/settingsStore.ts';

export interface AudioGainNodeLike {
  gain: {
    setValueAtTime: (value: number, startTime: number) => void;
    exponentialRampToValueAtTime: (value: number, endTime: number) => void;
  };
  connect: (destination: unknown) => void;
}

export interface AudioOscillatorLike {
  type: OscillatorType;
  frequency: {
    setValueAtTime: (value: number, startTime: number) => void;
    exponentialRampToValueAtTime?: (value: number, endTime: number) => void;
  };
  connect: (destination: unknown) => void;
  start: (when?: number) => void;
  stop: (when?: number) => void;
}

export interface AudioContextLike {
  state: AudioContextState;
  currentTime: number;
  destination: unknown;
  resume: () => Promise<void>;
  createOscillator: () => AudioOscillatorLike;
  createGain: () => AudioGainNodeLike;
}

export type AudioContextFactory = () => AudioContextLike | null;

// Pentatonic-flavored warm marimba scale frequencies (Hz) for digits 1..9
const DIGIT_FREQUENCIES = [0, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99, 880.0, 987.77];

let customFactory: AudioContextFactory | null = null;
let sharedCtx: AudioContextLike | null = null;

interface WebkitAudioWindow {
  AudioContext?: new () => AudioContextLike;
  webkitAudioContext?: new () => AudioContextLike;
}

function defaultFactory(): AudioContextLike | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as WebkitAudioWindow;
  const Ctor = w.AudioContext ?? w.webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export function setAudioContextFactory(factory: AudioContextFactory | null): void {
  customFactory = factory;
  sharedCtx = null;
}

function getAudioContext(): AudioContextLike | null {
  if (!useSettingsStore.getState().soundEnabled) return null;
  if (!sharedCtx) {
    sharedCtx = customFactory ? customFactory() : defaultFactory();
  }
  if (!sharedCtx) return null;
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  options: {
    type?: OscillatorType;
    gain?: number;
    delaySec?: number;
    endFreq?: number;
  } = {},
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const start = ctx.currentTime + (options.delaySec ?? 0);
    const end = start + durationSec;
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = options.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (options.endFreq && osc.frequency.exponentialRampToValueAtTime) {
      osc.frequency.exponentialRampToValueAtTime(options.endFreq, end);
    }

    const peak = options.gain ?? 0.08;
    gainNode.gain.setValueAtTime(0.0001, start);
    gainNode.gain.exponentialRampToValueAtTime(peak, start + 0.012);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start(start);
    osc.stop(end + 0.01);
  } catch {
    // Ignore audio synthesis errors on constrained browsers
  }
}

export const soundEngine = {
  unlockAudio(): void {
    getAudioContext();
  },

  playTap(): void {
    playTone(540, 0.045, { type: 'sine', gain: 0.035 });
  },

  playDigit(digit: number): void {
    const freq = DIGIT_FREQUENCIES[digit] ?? 523.25;
    playTone(freq, 0.11, { type: 'triangle', gain: 0.075 });
  },

  playNote(): void {
    playTone(860, 0.04, { type: 'sine', gain: 0.04 });
  },

  playErase(): void {
    playTone(420, 0.09, { type: 'sine', gain: 0.055, endFreq: 240 });
  },

  playConflict(): void {
    playTone(210, 0.09, { type: 'triangle', gain: 0.08 });
    playTone(175, 0.12, { type: 'triangle', gain: 0.08, delaySec: 0.07 });
  },

  playUnitComplete(): void {
    playTone(523.25, 0.13, { type: 'triangle', gain: 0.075, delaySec: 0 });
    playTone(659.25, 0.13, { type: 'triangle', gain: 0.075, delaySec: 0.07 });
    playTone(783.99, 0.22, { type: 'sine', gain: 0.085, delaySec: 0.14 });
  },

  playCheckClean(): void {
    playTone(659.25, 0.12, { type: 'sine', gain: 0.07, delaySec: 0 });
    playTone(880.0, 0.18, { type: 'sine', gain: 0.08, delaySec: 0.08 });
  },

  playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((freq, idx) => {
      playTone(freq, idx === notes.length - 1 ? 0.36 : 0.14, {
        type: 'triangle',
        gain: 0.085,
        delaySec: idx * 0.08,
      });
    });
  },
};
