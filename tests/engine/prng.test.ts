import { describe, expect, it } from 'vitest';
import { createRng, hashSeed, shuffle } from '../../src/engine/prng.ts';

describe('prng', () => {
  it('produces deterministic 32-bit unsigned hashes for strings', () => {
    const h1 = hashSeed('sweet-sudoku-v1-daily:2026-12-06');
    const h2 = hashSeed('sweet-sudoku-v1-daily:2026-12-06');
    const h3 = hashSeed('sweet-sudoku-v1-daily:2026-12-07');

    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).toBeGreaterThanOrEqual(0);
    expect(h1).toBeLessThan(2 ** 32);
  });

  it('generates identical sequences for identical seeds and values in [0, 1)', () => {
    const rngA = createRng('2026-12-06');
    const rngB = createRng('2026-12-06');
    const rngC = createRng('2026-12-07');

    const seqA = Array.from({ length: 20 }, () => rngA());
    const seqB = Array.from({ length: 20 }, () => rngB());
    const seqC = Array.from({ length: 20 }, () => rngC());

    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('shuffles arrays deterministically while preserving multiset elements', () => {
    const base = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const s1 = shuffle(base.slice(), createRng(42));
    const s2 = shuffle(base.slice(), createRng(42));

    expect(s1).toEqual(s2);
    expect([...s1].sort((a, b) => a - b)).toEqual(base);
  });
});
