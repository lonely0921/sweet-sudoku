import { describe, expect, it } from 'vitest';
import { PuzzlePool } from '../../src/engine/puzzlePool.ts';
import { hasUniqueSolution } from '../../src/engine/solver.ts';

describe('PuzzlePool', () => {
  it('falls back cleanly without Worker/localStorage and caches daily puzzles', async () => {
    const pool = new PuzzlePool({
      enableStorage: false,
      enableWorker: false,
      targetSize: 1,
    });

    pool.warmUp();
    await new Promise((r) => setTimeout(r, 40));

    expect(pool.getPoolSize('easy')).toBeLessThanOrEqual(1);

    const p1 = await pool.takePuzzle('easy');
    expect(p1.difficulty).toBe('easy');
    expect(hasUniqueSolution(p1.puzzle)).toBe(true);

    const d1 = await pool.getDailyPuzzle('2026-12-06');
    const d2 = await pool.getDailyPuzzle('2026-12-06');
    expect(d1).toBe(d2);

    pool.dispose();
  });
});
