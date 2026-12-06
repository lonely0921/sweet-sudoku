import { describe, expect, it } from 'vitest';
import {
  generateDailyPuzzle,
  generatePuzzle,
  getDailyDifficulty,
  transformPuzzle,
} from '../../src/engine/generator.ts';
import { gradePuzzle } from '../../src/engine/grader.ts';
import { createRng } from '../../src/engine/prng.ts';
import { hasUniqueSolution, solve } from '../../src/engine/solver.ts';
import { DIFFICULTIES } from '../../src/engine/types.ts';

describe('generator', () => {
  it('generates valid, uniquely-solvable, tier-matched puzzles across all 4 difficulties', () => {
    for (const difficulty of DIFFICULTIES) {
      const generated = generatePuzzle(difficulty, { seed: `test-${difficulty}` });

      expect(generated.difficulty).toBe(difficulty);
      expect(generated.puzzle).toHaveLength(81);
      expect(generated.solution).toHaveLength(81);
      expect(hasUniqueSolution(generated.puzzle)).toBe(true);
      expect(solve(generated.puzzle)).toEqual(generated.solution);

      for (let i = 0; i < 81; i++) {
        if (generated.puzzle[i] !== 0) {
          expect(generated.puzzle[i]).toBe(generated.solution[i]);
        }
      }

      const regraded = gradePuzzle(generated.puzzle);
      expect(regraded.solvable).toBe(true);
      expect(regraded.difficulty).toBe(difficulty);
    }
  });

  it('preserves uniqueness and logical difficulty under transformPuzzle', () => {
    const base = generatePuzzle('hard', { seed: 'transform-base' });
    const transformed = transformPuzzle(base.puzzle, createRng(999));

    expect(hasUniqueSolution(transformed)).toBe(true);
    const g = gradePuzzle(transformed);
    expect(g.solvable).toBe(true);
    expect(g.difficulty).toBe('hard');
  });

  it('generates deterministic daily puzzles per dateKey', () => {
    const a1 = generateDailyPuzzle('2026-12-06');
    const a2 = generateDailyPuzzle('2026-12-06');
    const b = generateDailyPuzzle('2026-12-07');

    expect(a1.id).toBe('daily-2026-12-06');
    expect(a1.dateKey).toBe('2026-12-06');
    expect(a1.puzzle).toEqual(a2.puzzle);
    expect(a1.solution).toEqual(a2.solution);
    expect(a1.puzzle).not.toEqual(b.puzzle);
    expect(getDailyDifficulty('2026-12-07')).toBe('easy'); // Monday
    expect(getDailyDifficulty('2026-12-06')).toBe('expert'); // Sunday
  });

  it('produces valid expert & hard puzzles reliably across multiple seeds and fallback path', () => {
    for (const seed of ['exp-a', 'exp-b', 'exp-c']) {
      const exp = generatePuzzle('expert', { seed });
      expect(exp.grade.solvable).toBe(true);
      expect(exp.grade.difficulty).toBe('expert');
      expect(hasUniqueSolution(exp.puzzle)).toBe(true);
    }

    const hardFallback = generatePuzzle('hard', { seed: 'fb-h', maxAttempts: 0 });
    expect(hardFallback.grade.difficulty).toBe('hard');
    expect(hasUniqueSolution(hardFallback.puzzle)).toBe(true);

    const expFallback = generatePuzzle('expert', { seed: 'fb-e', maxAttempts: 0 });
    expect(expFallback.grade.difficulty).toBe('expert');
    expect(hasUniqueSolution(expFallback.puzzle)).toBe(true);
  });
});
