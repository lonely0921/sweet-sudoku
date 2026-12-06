import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DESSERTS, getDessertsByDifficulty } from '../../src/data/desserts.ts';
import {
  type DailyRecord,
  computeDailyStreak,
  useMetaStore,
} from '../../src/store/metaStore.ts';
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

describe('metaStore & desserts', () => {
  beforeEach(() => {
    setStorageBackend(createMemoryStorage());
    useMetaStore.getState().resetMeta();
  });

  afterEach(() => {
    setStorageBackend(null);
  });

  it('contains 24 unique desserts (6 per difficulty)', () => {
    expect(DESSERTS).toHaveLength(24);
    expect(new Set(DESSERTS.map((d) => d.id)).size).toBe(24);
    expect(getDessertsByDifficulty('easy')).toHaveLength(6);
    expect(getDessertsByDifficulty('medium')).toHaveLength(6);
    expect(getDessertsByDifficulty('hard')).toHaveLength(6);
    expect(getDessertsByDifficulty('expert')).toHaveLength(6);
  });

  it('updates stats and unlocks all 6 tier desserts before incrementing repeat counts', () => {
    useMetaStore.getState().recordGameStarted('easy');
    expect(useMetaStore.getState().stats.easy.started).toBe(1);

    const unlockedIds: string[] = [];
    for (let i = 0; i < 6; i++) {
      const reward = useMetaStore.getState().recordGameCompleted({
        mode: 'free',
        difficulty: 'easy',
        timeSeconds: 120 - i * 5,
        usedCheckErrors: i === 2,
      });
      expect(reward.isNewUnlock).toBe(true);
      unlockedIds.push(reward.dessertId);
    }

    expect(new Set(unlockedIds).size).toBe(6);

    const seventh = useMetaStore.getState().recordGameCompleted({
      mode: 'free',
      difficulty: 'easy',
      timeSeconds: 150,
      usedCheckErrors: false,
    });
    expect(seventh.isNewUnlock).toBe(false);
    expect(useMetaStore.getState().album[seventh.dessertId]?.count).toBe(2);

    const easyStats = useMetaStore.getState().stats.easy;
    expect(easyStats.completed).toBe(7);
    expect(easyStats.bestTimeSeconds).toBe(95);
    expect(easyStats.zeroCheckClears).toBe(6);
  });

  it('tracks daily records and computes current & best streaks accurately', () => {
    const history: Record<string, DailyRecord> = {
      '2026-12-01': {
        dateKey: '2026-12-01',
        difficulty: 'medium',
        completedAt: '2026-12-01T10:00:00.000Z',
        timeSeconds: 200,
        usedCheckErrors: false,
        isOnTime: true,
      },
      '2026-12-02': {
        dateKey: '2026-12-02',
        difficulty: 'medium',
        completedAt: '2026-12-02T10:00:00.000Z',
        timeSeconds: 180,
        usedCheckErrors: false,
        isOnTime: true,
      },
      '2026-12-04': {
        dateKey: '2026-12-04',
        difficulty: 'hard',
        completedAt: '2026-12-04T10:00:00.000Z',
        timeSeconds: 300,
        usedCheckErrors: false,
        isOnTime: true,
      },
      '2026-12-05': {
        dateKey: '2026-12-05',
        difficulty: 'expert',
        completedAt: '2026-12-05T10:00:00.000Z',
        timeSeconds: 400,
        usedCheckErrors: true,
        isOnTime: true,
      },
    };

    // Today (12-06) not completed yet, yesterday (12-05) completed -> current streak 2
    expect(computeDailyStreak(history, '2026-12-06')).toEqual({ current: 2, best: 2 });

    // Completing today extends streak to 3
    useMetaStore.getState().recordGameCompleted({
      mode: 'daily',
      difficulty: 'expert',
      timeSeconds: 250,
      usedCheckErrors: false,
      dateKey: '2026-12-06',
      todayKey: '2026-12-06',
    });
    expect(useMetaStore.getState().dailyHistory['2026-12-06']?.isOnTime).toBe(true);

    // Gap breaks current streak
    expect(computeDailyStreak(history, '2026-12-08')).toEqual({ current: 0, best: 2 });
  });
});
