import { create } from 'zustand';
import { getDessertsByDifficulty } from '../data/desserts.ts';
import { DIFFICULTIES, type Difficulty } from '../engine/types.ts';
import { STORAGE_KEYS, readStorage, writeStorage } from './storage.ts';

export interface DifficultyStats {
  started: number;
  completed: number;
  bestTimeSeconds: number | null;
  totalTimeSeconds: number;
  zeroCheckClears: number;
}

export type StatsMap = Record<Difficulty, DifficultyStats>;

export interface DailyRecord {
  dateKey: string;
  difficulty: Difficulty;
  completedAt: string;
  timeSeconds: number;
  usedCheckErrors: boolean;
  isOnTime: boolean;
}

export interface AlbumEntry {
  dessertId: string;
  unlockedAt: string;
  count: number;
}

export interface UnlockReward {
  dessertId: string;
  isNewUnlock: boolean;
}

export interface CompleteGameParams {
  mode: 'free' | 'daily';
  difficulty: Difficulty;
  timeSeconds: number;
  usedCheckErrors: boolean;
  dateKey?: string;
  todayKey?: string;
}

export interface MetaState {
  stats: StatsMap;
  dailyHistory: Record<string, DailyRecord>;
  album: Record<string, AlbumEntry>;
  recordGameStarted: (difficulty: Difficulty) => void;
  recordGameCompleted: (params: CompleteGameParams) => UnlockReward;
  hydrateFromStorage: () => void;
  resetMeta: () => void;
}

function createEmptyDifficultyStats(): DifficultyStats {
  return {
    started: 0,
    completed: 0,
    bestTimeSeconds: null,
    totalTimeSeconds: 0,
    zeroCheckClears: 0,
  };
}

export function createEmptyStats(): StatsMap {
  return {
    easy: createEmptyDifficultyStats(),
    medium: createEmptyDifficultyStats(),
    hard: createEmptyDifficultyStats(),
    expert: createEmptyDifficultyStats(),
  };
}

export function getTodayDateKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateKeyToDayNumber(dateKey: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcMs = Date.UTC(year, month - 1, day);
  return Math.floor(utcMs / 86_400_000);
}

export function computeDailyStreak(
  history: Record<string, DailyRecord>,
  todayKey: string = getTodayDateKey(),
): { current: number; best: number } {
  const daySet = new Set<number>();
  for (const key of Object.keys(history)) {
    const dayNum = parseDateKeyToDayNumber(key);
    if (dayNum !== null) {
      daySet.add(dayNum);
    }
  }

  if (daySet.size === 0) {
    return { current: 0, best: 0 };
  }

  const sortedDays = Array.from(daySet).sort((a, b) => a - b);
  let best = 1;
  let run = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    if ((sortedDays[i] ?? 0) === (sortedDays[i - 1] ?? 0) + 1) {
      run++;
      if (run > best) best = run;
    } else {
      run = 1;
    }
  }

  let current = 0;
  const todayNum = parseDateKeyToDayNumber(todayKey);
  if (todayNum !== null) {
    let cursor = daySet.has(todayNum) ? todayNum : daySet.has(todayNum - 1) ? todayNum - 1 : null;
    while (cursor !== null && daySet.has(cursor)) {
      current++;
      cursor--;
    }
  }

  return { current, best };
}

function isValidStatsMap(val: unknown): val is StatsMap {
  if (typeof val !== 'object' || val === null) return false;
  const obj = val as Partial<Record<Difficulty, unknown>>;
  return DIFFICULTIES.every((diff) => {
    const entry = obj[diff] as Partial<DifficultyStats> | undefined;
    return (
      typeof entry === 'object' &&
      entry !== null &&
      typeof entry.started === 'number' &&
      typeof entry.completed === 'number' &&
      (entry.bestTimeSeconds === null || typeof entry.bestTimeSeconds === 'number') &&
      typeof entry.totalTimeSeconds === 'number' &&
      typeof entry.zeroCheckClears === 'number'
    );
  });
}

function isValidDailyHistory(val: unknown): val is Record<string, DailyRecord> {
  if (typeof val !== 'object' || val === null || Array.isArray(val)) return false;
  for (const entry of Object.values(val as Record<string, unknown>)) {
    if (typeof entry !== 'object' || entry === null) return false;
    const rec = entry as Partial<DailyRecord>;
    if (
      typeof rec.dateKey !== 'string' ||
      typeof rec.difficulty !== 'string' ||
      typeof rec.completedAt !== 'string' ||
      typeof rec.timeSeconds !== 'number' ||
      typeof rec.usedCheckErrors !== 'boolean' ||
      typeof rec.isOnTime !== 'boolean'
    ) {
      return false;
    }
  }
  return true;
}

function isValidAlbum(val: unknown): val is Record<string, AlbumEntry> {
  if (typeof val !== 'object' || val === null || Array.isArray(val)) return false;
  for (const entry of Object.values(val as Record<string, unknown>)) {
    if (typeof entry !== 'object' || entry === null) return false;
    const rec = entry as Partial<AlbumEntry>;
    if (
      typeof rec.dessertId !== 'string' ||
      typeof rec.unlockedAt !== 'string' ||
      typeof rec.count !== 'number'
    ) {
      return false;
    }
  }
  return true;
}

function loadMetaFromStorage(): {
  stats: StatsMap;
  dailyHistory: Record<string, DailyRecord>;
  album: Record<string, AlbumEntry>;
} {
  return {
    stats: readStorage(STORAGE_KEYS.STATS, createEmptyStats(), isValidStatsMap),
    dailyHistory: readStorage(STORAGE_KEYS.DAILY_HISTORY, {}, isValidDailyHistory),
    album: readStorage(STORAGE_KEYS.ALBUM, {}, isValidAlbum),
  };
}

export const useMetaStore = create<MetaState>((set, get) => ({
  ...loadMetaFromStorage(),

  recordGameStarted: (difficulty) => {
    const prev = get().stats;
    const current = prev[difficulty];
    const nextStats: StatsMap = {
      ...prev,
      [difficulty]: {
        ...current,
        started: current.started + 1,
      },
    };
    set({ stats: nextStats });
    writeStorage(STORAGE_KEYS.STATS, nextStats);
  },

  recordGameCompleted: ({
    mode,
    difficulty,
    timeSeconds,
    usedCheckErrors,
    dateKey,
    todayKey,
  }) => {
    const state = get();
    const prevStat = state.stats[difficulty];
    const nextCompleted = prevStat.completed + 1;
    const nextBest =
      prevStat.bestTimeSeconds === null
        ? timeSeconds
        : Math.min(prevStat.bestTimeSeconds, timeSeconds);

    const nextStats: StatsMap = {
      ...state.stats,
      [difficulty]: {
        ...prevStat,
        completed: nextCompleted,
        bestTimeSeconds: nextBest,
        totalTimeSeconds: prevStat.totalTimeSeconds + timeSeconds,
        zeroCheckClears: prevStat.zeroCheckClears + (usedCheckErrors ? 0 : 1),
      },
    };

    const nowIso = new Date().toISOString();

    let nextDailyHistory = state.dailyHistory;
    if (mode === 'daily' && dateKey) {
      const effectiveToday = todayKey ?? getTodayDateKey();
      const onTimeNow = dateKey === effectiveToday;
      const existing = state.dailyHistory[dateKey];
      const nextRecord: DailyRecord = existing
        ? {
            dateKey,
            difficulty,
            completedAt: existing.completedAt,
            timeSeconds: Math.min(existing.timeSeconds, timeSeconds),
            usedCheckErrors: existing.usedCheckErrors && usedCheckErrors,
            isOnTime: existing.isOnTime || onTimeNow,
          }
        : {
            dateKey,
            difficulty,
            completedAt: nowIso,
            timeSeconds,
            usedCheckErrors,
            isOnTime: onTimeNow,
          };

      nextDailyHistory = {
        ...state.dailyHistory,
        [dateKey]: nextRecord,
      };
      writeStorage(STORAGE_KEYS.DAILY_HISTORY, nextDailyHistory);
    }

    // Unlock dessert reward prioritizing uncollected desserts from this difficulty tier
    const tierDesserts = getDessertsByDifficulty(difficulty);
    const uncollected = tierDesserts.find((d) => !state.album[d.id]);
    let reward: UnlockReward;
    const nextAlbum = { ...state.album };

    if (uncollected) {
      nextAlbum[uncollected.id] = {
        dessertId: uncollected.id,
        unlockedAt: nowIso,
        count: 1,
      };
      reward = { dessertId: uncollected.id, isNewUnlock: true };
    } else {
      const fallback = tierDesserts[(nextCompleted - 1) % tierDesserts.length]!;
      const existingEntry = nextAlbum[fallback.id];
      nextAlbum[fallback.id] = {
        dessertId: fallback.id,
        unlockedAt: existingEntry?.unlockedAt ?? nowIso,
        count: (existingEntry?.count ?? 0) + 1,
      };
      reward = { dessertId: fallback.id, isNewUnlock: false };
    }

    set({
      stats: nextStats,
      dailyHistory: nextDailyHistory,
      album: nextAlbum,
    });

    writeStorage(STORAGE_KEYS.STATS, nextStats);
    writeStorage(STORAGE_KEYS.ALBUM, nextAlbum);

    return reward;
  },

  hydrateFromStorage: () => {
    set(loadMetaFromStorage());
  },

  resetMeta: () => {
    const empty = {
      stats: createEmptyStats(),
      dailyHistory: {},
      album: {},
    };
    set(empty);
    writeStorage(STORAGE_KEYS.STATS, empty.stats);
    writeStorage(STORAGE_KEYS.DAILY_HISTORY, empty.dailyHistory);
    writeStorage(STORAGE_KEYS.ALBUM, empty.album);
  },
}));
