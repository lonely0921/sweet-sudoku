import { gradePuzzle } from './grader.ts';
import { hashSeed } from './prng.ts';
import { hasUniqueSolution, isValidGrid, solve } from './solver.ts';
import type { GeneratedPuzzle, Grid } from './types.ts';

/**
 * Encodes an 81-cell givens grid into a compact URL-safe string.
 * Digits 1-9 stay literal; 1..26 consecutive zeros encode as 'a'..'z'.
 */
export function encodePuzzleCode(givens: readonly number[]): string {
  if (givens.length !== 81) {
    throw new Error('encodePuzzleCode requires an 81-cell grid');
  }

  let out = '';
  let zeroRun = 0;

  const flushZeros = (): void => {
    while (zeroRun > 0) {
      const chunk = Math.min(26, zeroRun);
      out += String.fromCharCode(96 + chunk);
      zeroRun -= chunk;
    }
  };

  for (let i = 0; i < 81; i++) {
    const val = givens[i] ?? 0;
    if (val === 0) {
      zeroRun++;
    } else if (val >= 1 && val <= 9 && Number.isInteger(val)) {
      flushZeros();
      out += String(val);
    } else {
      throw new Error(`Invalid cell value at ${i}: ${val}`);
    }
  }
  flushZeros();
  return out;
}

/**
 * Decodes either a compact RLE puzzle code or a standard 81-char ('0'/'.'/'1'-'9') string.
 */
export function decodePuzzleCode(raw: string): Grid | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return null;

  if (trimmed.length === 81 && /^[0-9.]{81}$/.test(trimmed)) {
    return Array.from(trimmed, (ch) => {
      if (ch === '.' || ch === '0') return 0;
      return Number(ch);
    });
  }

  const grid: number[] = [];
  for (let i = 0; i < trimmed.length; i++) {
    const code = trimmed.charCodeAt(i);
    if (code >= 49 && code <= 57) {
      grid.push(code - 48);
    } else if (code >= 97 && code <= 122) {
      const zeros = code - 96;
      for (let z = 0; z < zeros; z++) {
        grid.push(0);
      }
    } else {
      return null;
    }
    if (grid.length > 81) return null;
  }

  return grid.length === 81 ? grid : null;
}

/**
 * Decodes and validates a shared puzzle code, verifying unique solution & grading difficulty.
 */
export function buildSharedPuzzle(rawCode: string): GeneratedPuzzle | null {
  const puzzle = decodePuzzleCode(rawCode);
  if (!puzzle || !isValidGrid(puzzle) || !hasUniqueSolution(puzzle)) {
    return null;
  }

  const solution = solve(puzzle);
  if (!solution) return null;

  const grade = gradePuzzle(puzzle);
  const difficulty = grade.difficulty ?? 'expert';
  const givens = puzzle.reduce((count, v) => (v !== 0 ? count + 1 : count), 0);
  const canonical = encodePuzzleCode(puzzle);

  return {
    id: `shared-${hashSeed(canonical).toString(36)}`,
    puzzle,
    solution,
    difficulty,
    givens,
    grade,
  };
}

export function buildShareUrl(givens: readonly number[], baseHref?: string): string {
  const code = encodePuzzleCode(givens);
  if (!baseHref) {
    return `?p=${code}`;
  }
  const url = new URL(baseHref);
  url.search = '';
  url.hash = '';
  url.searchParams.set('p', code);
  return url.toString();
}
