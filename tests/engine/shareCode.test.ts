import { describe, expect, it } from 'vitest';
import { generatePuzzle } from '../../src/engine/generator.ts';
import {
  buildShareUrl,
  buildSharedPuzzle,
  decodePuzzleCode,
  encodePuzzleCode,
} from '../../src/engine/shareCode.ts';
import { hasUniqueSolution } from '../../src/engine/solver.ts';

describe('shareCode', () => {
  it('round-trips 81-cell puzzles compactly via RLE encoding', () => {
    const generated = generatePuzzle('medium', { seed: 'share-roundtrip' });
    const code = encodePuzzleCode(generated.puzzle);

    expect(code.length).toBeLessThan(81);
    expect(decodePuzzleCode(code)).toEqual(generated.puzzle);
  });

  it('decodes raw 81-char strings with zeros or dots', () => {
    const generated = generatePuzzle('easy', { seed: 'share-raw81' });
    const rawDots = generated.puzzle.map((v) => (v === 0 ? '.' : String(v))).join('');
    expect(decodePuzzleCode(rawDots)).toEqual(generated.puzzle);
  });

  it('validates uniqueness and grades shared puzzles, rejecting invalid codes', () => {
    const generated = generatePuzzle('hard', { seed: 'share-valid-hard' });
    const code = encodePuzzleCode(generated.puzzle);

    const parsed = buildSharedPuzzle(code);
    expect(parsed).not.toBeNull();
    expect(parsed!.puzzle).toEqual(generated.puzzle);
    expect(parsed!.solution).toEqual(generated.solution);
    expect(parsed!.difficulty).toBe('hard');
    expect(hasUniqueSolution(parsed!.puzzle)).toBe(true);

    // Invalid codes
    expect(buildSharedPuzzle('')).toBeNull();
    expect(buildSharedPuzzle('not-a-valid-code!')).toBeNull();
    // Multi-solution grid (all zeros)
    const emptyCode = encodePuzzleCode(new Array<number>(81).fill(0));
    expect(buildSharedPuzzle(emptyCode)).toBeNull();
  });

  it('builds a clean ?p= share URL stripping stale search and hash params', () => {
    const generated = generatePuzzle('easy', { seed: 'share-url' });
    const url = buildShareUrl(
      generated.puzzle,
      'https://lonely0921.github.io/sweet-sudoku/?old=1#section',
    );
    const parsedUrl = new URL(url);
    expect(parsedUrl.origin).toBe('https://lonely0921.github.io');
    expect(parsedUrl.pathname).toBe('/sweet-sudoku/');
    expect(parsedUrl.hash).toBe('');
    expect(parsedUrl.searchParams.has('old')).toBe(false);
    expect(decodePuzzleCode(parsedUrl.searchParams.get('p') ?? '')).toEqual(
      generated.puzzle,
    );
  });
});
