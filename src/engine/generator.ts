import { POPCOUNT_512 } from './constants.ts';
import { gradePuzzle, solveWithHumanLogic } from './grader.ts';
import { createRng, hashSeed, shuffle } from './prng.ts';
import { hasUniqueSolution, solve } from './solver.ts';
import type { Difficulty, GeneratedPuzzle, GradeResult, Grid } from './types.ts';

// Verified classic seed templates used only as bounded-budget fallback when random mining
// exceeds maxAttempts, always transformed via Sudoku-preserving isomorphisms and re-verified.
const HARD_FALLBACK_SEEDS: readonly string[] = [
  '003020600900305001001806400008102900700000008006708200002609500800203009005010300',
  '020608000580009700000040000370000500600000004008000013000020000009800036000306090',
];

const EXPERT_FALLBACK_SEEDS: readonly string[] = [
  '000000010400000000020000000000050407008000300001090000300400200050100000000806000',
  '100007090030020008009600500005300900010080002600004000300000010040000007007000300',
];

function parsePuzzleString(str: string): Grid {
  const out = new Array<number>(81).fill(0);
  for (let i = 0; i < 81 && i < str.length; i++) {
    const ch = str.charCodeAt(i) - 48;
    out[i] = ch >= 1 && ch <= 9 ? ch : 0;
  }
  return out;
}

function countGivens(grid: readonly number[]): number {
  let count = 0;
  for (let i = 0; i < 81; i++) {
    if ((grid[i] ?? 0) !== 0) count++;
  }
  return count;
}

export function generateFullBoard(rng: () => number = Math.random): Grid {
  const empty = new Array<number>(81).fill(0);
  const solved = solve(empty, rng);
  if (!solved) {
    throw new Error('Failed to generate a full Sudoku board');
  }
  return solved;
}

/**
 * Applies valid Sudoku-group isomorphisms (digit relabeling, band/stack/row/col
 * permutations, optional transposition) preserving uniqueness and logical tier.
 */
export function transformPuzzle(puzzle: readonly number[], rng: () => number): Grid {
  const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
  const digitMap = [0, ...digits];

  const bandOrder = shuffle([0, 1, 2], rng);
  const stackOrder = shuffle([0, 1, 2], rng);

  const rowMap = new Array<number>(9).fill(0);
  const colMap = new Array<number>(9).fill(0);

  for (let b = 0; b < 3; b++) {
    const srcBand = bandOrder[b] ?? b;
    const withinBand = shuffle([0, 1, 2], rng);
    for (let i = 0; i < 3; i++) {
      rowMap[b * 3 + i] = srcBand * 3 + (withinBand[i] ?? i);
    }

    const srcStack = stackOrder[b] ?? b;
    const withinStack = shuffle([0, 1, 2], rng);
    for (let i = 0; i < 3; i++) {
      colMap[b * 3 + i] = srcStack * 3 + (withinStack[i] ?? i);
    }
  }

  const transpose = rng() < 0.5;
  const result = new Array<number>(81).fill(0);

  for (let r = 0; r < 9; r++) {
    const sr = rowMap[r] ?? r;
    for (let c = 0; c < 9; c++) {
      const sc = colMap[c] ?? c;
      const val = puzzle[sr * 9 + sc] ?? 0;
      const mapped = val === 0 ? 0 : (digitMap[val] ?? val);
      const outIdx = transpose ? c * 9 + r : r * 9 + c;
      result[outIdx] = mapped;
    }
  }

  return result;
}

function buildGeneratedPuzzle(
  puzzle: Grid,
  solution: Grid,
  grade: GradeResult,
  difficulty: Difficulty,
  idPrefix: string,
  rng: () => number,
  dateKey?: string,
): GeneratedPuzzle {
  const randSuffix = Math.floor(rng() * 0xffffffff)
    .toString(36)
    .padStart(6, '0');
  const result: GeneratedPuzzle = {
    id: dateKey ? `daily-${dateKey}` : `${idPrefix}-${difficulty}-${randSuffix}`,
    puzzle,
    solution,
    difficulty,
    givens: countGivens(puzzle),
    grade,
  };
  if (dateKey !== undefined) {
    result.dateKey = dateKey;
  }
  return result;
}

function tryGuidedBackfill(
  basePuzzle: Grid,
  solution: readonly number[],
  target: Difficulty,
  rng: () => number,
  maxSteps = 4,
): { puzzle: Grid; grade: GradeResult } | null {
  let working = basePuzzle.slice();

  for (let step = 0; step < maxSteps; step++) {
    const output = solveWithHumanLogic(working);
    if (output.grade.solvable && output.grade.difficulty === target) {
      return { puzzle: working, grade: output.grade };
    }
    if (output.grade.solvable) {
      // Already solvable at an easier or harder tier than desired
      return null;
    }

    // Pick stalled cells with smallest positive candidate count to guide solvability
    const stalled: Array<{ idx: number; count: number; tie: number }> = [];
    for (let i = 0; i < 81; i++) {
      if ((output.board[i] ?? 0) === 0) {
        const count = POPCOUNT_512[output.cands[i] ?? 0] ?? 9;
        stalled.push({ idx: i, count, tie: rng() });
      }
    }
    if (stalled.length === 0) return null;

    stalled.sort((a, b) => a.count - b.count || a.tie - b.tie);
    const candidatesToTry = stalled.slice(0, 4);

    let bestNext: Grid | null = null;
    let bestSolvedCells = -1;

    for (const cand of candidatesToTry) {
      const next = working.slice();
      next[cand.idx] = solution[cand.idx] ?? 0;
      const nextOutput = solveWithHumanLogic(next);
      if (nextOutput.grade.solvable && nextOutput.grade.difficulty === target) {
        return { puzzle: next, grade: nextOutput.grade };
      }
      if (!nextOutput.grade.solvable) {
        const filled = nextOutput.board.reduce((acc, v) => (v !== 0 ? acc + 1 : acc), 0);
        if (filled > bestSolvedCells) {
          bestSolvedCells = filled;
          bestNext = next;
        }
      }
    }

    if (!bestNext) return null;
    working = bestNext;
  }

  return null;
}

function tryMineOnce(
  target: Difficulty,
  rng: () => number,
): { puzzle: Grid; solution: Grid; grade: GradeResult } | null {
  const solution = generateFullBoard(rng);
  const puzzle = solution.slice();

  const pairIndices = shuffle(
    Array.from({ length: 41 }, (_, i) => i),
    rng,
  );

  if (target === 'easy') {
    const minGivens = 36 + Math.floor(rng() * 6); // 36..41
    let givens = 81;
    for (const i of pairIndices) {
      if (givens <= minGivens) break;
      const mirror = 80 - i;
      const v1 = puzzle[i] ?? 0;
      const v2 = puzzle[mirror] ?? 0;
      if (v1 === 0) continue;

      puzzle[i] = 0;
      if (mirror !== i) puzzle[mirror] = 0;

      const nextGivens = givens - (mirror === i ? 1 : 2);
      if (nextGivens < minGivens || !hasUniqueSolution(puzzle)) {
        puzzle[i] = v1;
        if (mirror !== i) puzzle[mirror] = v2;
        continue;
      }

      const g = gradePuzzle(puzzle);
      if (g.solvable && g.difficulty === 'easy') {
        givens = nextGivens;
      } else {
        puzzle[i] = v1;
        if (mirror !== i) puzzle[mirror] = v2;
      }
    }

    const finalGrade = gradePuzzle(puzzle);
    if (finalGrade.solvable && finalGrade.difficulty === 'easy') {
      return { puzzle, solution, grade: finalGrade };
    }
    return null;
  }

  if (target === 'medium') {
    const minGivens = 30 + Math.floor(rng() * 5); // 30..34
    let givens = 81;
    for (const i of pairIndices) {
      if (givens <= minGivens) break;
      const mirror = 80 - i;
      const v1 = puzzle[i] ?? 0;
      const v2 = puzzle[mirror] ?? 0;
      if (v1 === 0) continue;

      puzzle[i] = 0;
      if (mirror !== i) puzzle[mirror] = 0;
      const nextGivens = givens - (mirror === i ? 1 : 2);

      if (nextGivens < minGivens || !hasUniqueSolution(puzzle)) {
        puzzle[i] = v1;
        if (mirror !== i) puzzle[mirror] = v2;
        continue;
      }

      const g = gradePuzzle(puzzle);
      if (g.solvable && (g.maxTier === 1 || g.maxTier === 2)) {
        givens = nextGivens;
        if (g.difficulty === 'medium' && givens <= 36) {
          return { puzzle, solution, grade: g };
        }
      } else {
        puzzle[i] = v1;
        if (mirror !== i) puzzle[mirror] = v2;
      }
    }

    // Try single-cell removals to reach Tier 2 if still Tier 1
    const singleIndices = shuffle(
      Array.from({ length: 81 }, (_, i) => i),
      rng,
    );
    for (const i of singleIndices) {
      if (givens <= 29) break;
      const v = puzzle[i] ?? 0;
      if (v === 0) continue;
      puzzle[i] = 0;
      if (!hasUniqueSolution(puzzle)) {
        puzzle[i] = v;
        continue;
      }
      const g = gradePuzzle(puzzle);
      if (g.solvable && g.difficulty === 'medium') {
        return { puzzle, solution, grade: g };
      }
      if (g.solvable && g.maxTier === 1) {
        givens--;
      } else {
        puzzle[i] = v;
      }
    }
    return null;
  }

  // 'hard' or 'expert': dig down toward minimal unique puzzle, then grade or guided-backfill
  for (const i of pairIndices) {
    const mirror = 80 - i;
    const v1 = puzzle[i] ?? 0;
    const v2 = puzzle[mirror] ?? 0;
    if (v1 === 0) continue;
    puzzle[i] = 0;
    if (mirror !== i) puzzle[mirror] = 0;
    if (!hasUniqueSolution(puzzle)) {
      puzzle[i] = v1;
      if (mirror !== i) puzzle[mirror] = v2;
    }
  }

  const singleIndices = shuffle(
    Array.from({ length: 81 }, (_, i) => i),
    rng,
  );
  for (const i of singleIndices) {
    const v = puzzle[i] ?? 0;
    if (v === 0) continue;
    puzzle[i] = 0;
    if (!hasUniqueSolution(puzzle)) {
      puzzle[i] = v;
    }
  }

  const grade = gradePuzzle(puzzle);
  if (grade.solvable && grade.difficulty === target) {
    return { puzzle, solution, grade };
  }

  if (!grade.solvable) {
    const backfilled = tryGuidedBackfill(puzzle, solution, target, rng, 4);
    if (backfilled) {
      return { puzzle: backfilled.puzzle, solution, grade: backfilled.grade };
    }
  }

  return null;
}

function tryFallbackSeeds(
  target: Difficulty,
  rng: () => number,
): { puzzle: Grid; solution: Grid; grade: GradeResult } | null {
  const seeds =
    target === 'expert'
      ? EXPERT_FALLBACK_SEEDS
      : target === 'hard'
        ? HARD_FALLBACK_SEEDS
        : [];
  if (seeds.length === 0) return null;

  const startIdx = Math.floor(rng() * seeds.length);
  for (let offset = 0; offset < seeds.length; offset++) {
    const raw = seeds[(startIdx + offset) % seeds.length];
    if (!raw) continue;
    const base = parsePuzzleString(raw);
    const transformed = transformPuzzle(base, rng);
    const solution = solve(transformed);
    if (!solution || !hasUniqueSolution(transformed)) continue;
    const grade = gradePuzzle(transformed);
    if (grade.solvable && grade.difficulty === target) {
      return { puzzle: transformed, solution, grade };
    }
  }
  return null;
}

export interface GeneratePuzzleOptions {
  seed?: number | string;
  maxAttempts?: number;
}

export function generatePuzzle(
  difficulty: Difficulty,
  options: GeneratePuzzleOptions = {},
): GeneratedPuzzle {
  const rng =
    options.seed !== undefined
      ? createRng(options.seed)
      : createRng(
          hashSeed(`${difficulty}:${Date.now()}:${Math.random().toString(36)}`),
        );

  const defaultAttempts =
    difficulty === 'expert' ? 12 : difficulty === 'hard' ? 14 : 18;
  const maxAttempts = options.maxAttempts ?? defaultAttempts;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidate = tryMineOnce(difficulty, rng);
    if (candidate) {
      return buildGeneratedPuzzle(
        candidate.puzzle,
        candidate.solution,
        candidate.grade,
        difficulty,
        'sweet',
        rng,
      );
    }
  }

  // Fallback for hard/expert if bounded mining didn't hit exact tier, or retry easy/medium
  const fallback = tryFallbackSeeds(difficulty, rng);
  if (fallback) {
    return buildGeneratedPuzzle(
      fallback.puzzle,
      fallback.solution,
      fallback.grade,
      difficulty,
      'sweet',
      rng,
    );
  }

  // Extended retry for easy/medium (virtually always succeeds within 1-2 tries)
  for (let extra = 0; extra < 40; extra++) {
    const candidate = tryMineOnce(difficulty, rng);
    if (candidate) {
      return buildGeneratedPuzzle(
        candidate.puzzle,
        candidate.solution,
        candidate.grade,
        difficulty,
        'sweet',
        rng,
      );
    }
  }

  throw new Error(`Unable to generate puzzle for difficulty: ${difficulty}`);
}

export function getDailyDifficulty(dateKey: string): Difficulty {
  const parts = dateKey.split('-').map((p) => Number(p));
  const year = parts[0] ?? 2026;
  const month = parts[1] ?? 1;
  const day = parts[2] ?? 1;
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();

  switch (utcDay) {
    case 1:
      return 'easy';
    case 2:
    case 3:
      return 'medium';
    case 4:
    case 5:
      return 'hard';
    default:
      return 'expert';
  }
}

export function generateDailyPuzzle(dateKey: string): GeneratedPuzzle {
  const difficulty = getDailyDifficulty(dateKey);
  const rng = createRng(`sweet-sudoku-v1-daily:${dateKey}`);
  const maxAttempts = difficulty === 'expert' ? 16 : 20;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidate = tryMineOnce(difficulty, rng);
    if (candidate) {
      return buildGeneratedPuzzle(
        candidate.puzzle,
        candidate.solution,
        candidate.grade,
        difficulty,
        'daily',
        rng,
        dateKey,
      );
    }
  }

  const fallback = tryFallbackSeeds(difficulty, rng);
  if (fallback) {
    return buildGeneratedPuzzle(
      fallback.puzzle,
      fallback.solution,
      fallback.grade,
      difficulty,
      'daily',
      rng,
      dateKey,
    );
  }

  for (let extra = 0; extra < 40; extra++) {
    const candidate = tryMineOnce(difficulty, rng);
    if (candidate) {
      return buildGeneratedPuzzle(
        candidate.puzzle,
        candidate.solution,
        candidate.grade,
        difficulty,
        'daily',
        rng,
        dateKey,
      );
    }
  }

  throw new Error(`Unable to generate daily puzzle for ${dateKey}`);
}
