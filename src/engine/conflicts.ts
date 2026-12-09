import {
  ALL_CANDIDATES,
  ALL_UNITS,
  BOXES,
  COLS,
  DIGIT_BIT,
  LOWEST_DIGIT_512,
  PEERS,
  POPCOUNT_512,
  ROWS,
} from './constants.ts';
import type { CompletedUnits, ConflictReport, Grid } from './types.ts';

/**
 * Pure non-spoiler board rule analyzer.
 * Only inspects row/col/box duplicate rules and placed digit counts — never reads any solution.
 */
export function analyzeBoard(grid: readonly number[]): ConflictReport {
  const conflictCells = new Set<number>();
  const digitCounts = new Array<number>(10).fill(0);
  const conflictingDigits = new Set<number>();

  for (let i = 0; i < 81; i++) {
    const val = grid[i] ?? 0;
    if (val >= 1 && val <= 9) {
      digitCounts[val] = (digitCounts[val] ?? 0) + 1;
    }
  }

  for (const unit of ALL_UNITS) {
    const positionsByDigit: number[][] = Array.from({ length: 10 }, () => []);
    for (const idx of unit.cells) {
      const val = grid[idx] ?? 0;
      if (val >= 1 && val <= 9) {
        positionsByDigit[val]?.push(idx);
      }
    }
    for (let d = 1; d <= 9; d++) {
      const positions = positionsByDigit[d];
      if (positions && positions.length > 1) {
        conflictingDigits.add(d);
        for (const pos of positions) {
          conflictCells.add(pos);
        }
      }
    }
  }

  return { conflictCells, digitCounts, conflictingDigits };
}

export function isDigitCompleted(report: ConflictReport, digit: number): boolean {
  if (digit < 1 || digit > 9) return false;
  return (report.digitCounts[digit] ?? 0) === 9 && !report.conflictingDigits.has(digit);
}

export function getRemainingCount(report: ConflictReport, digit: number): number {
  if (digit < 1 || digit > 9) return 0;
  return Math.max(0, 9 - (report.digitCounts[digit] ?? 0));
}

export function isBoardSolved(grid: readonly number[]): boolean {
  if (grid.length !== 81) return false;
  for (let i = 0; i < 81; i++) {
    const val = grid[i] ?? 0;
    if (val < 1 || val > 9) return false;
  }
  return analyzeBoard(grid).conflictCells.size === 0;
}

function isUnitComplete(grid: readonly number[], cells: readonly number[]): boolean {
  let seen = 0;
  for (const idx of cells) {
    const val = grid[idx] ?? 0;
    if (val < 1 || val > 9) return false;
    seen |= DIGIT_BIT[val] ?? 0;
  }
  return seen === ALL_CANDIDATES;
}

export function getCompletedUnits(grid: readonly number[]): CompletedUnits {
  if (grid.length !== 81) {
    return { rows: [], cols: [], boxes: [] };
  }
  const rows: number[] = [];
  const cols: number[] = [];
  const boxes: number[] = [];

  for (let i = 0; i < 9; i++) {
    const rowCells = ROWS[i];
    if (rowCells && isUnitComplete(grid, rowCells)) rows.push(i);

    const colCells = COLS[i];
    if (colCells && isUnitComplete(grid, colCells)) cols.push(i);

    const boxCells = BOXES[i];
    if (boxCells && isUnitComplete(grid, boxCells)) boxes.push(i);
  }

  return { rows, cols, boxes };
}

/**
 * On-demand error check against the unique solution.
 * Only inspects user-filled non-empty cells and never reveals the correct digit.
 */
export function checkErrorsAgainstSolution(
  grid: readonly number[],
  givens: readonly number[],
  solution: readonly number[],
): number[] {
  const errors: number[] = [];
  for (let i = 0; i < 81; i++) {
    const given = givens[i] ?? 0;
    const val = grid[i] ?? 0;
    if (given === 0 && val !== 0 && val !== (solution[i] ?? 0)) {
      errors.push(i);
    }
  }
  return errors;
}

/**
 * Pure non-spoiler endgame auto-finish solver.
 * Never accepts or reads `solution`. Returns a completed Grid ONLY when the board has
 * no rule conflicts, has at most `maxEmptyCells` empty cells, and every remaining cell
 * resolves strictly through iterative Naked Singles.
 */
export function computeNakedSingleAutoFinish(
  grid: readonly number[],
  maxEmptyCells = 20,
): Grid | null {
  if (grid.length !== 81) return null;

  let emptyCount = 0;
  for (let i = 0; i < 81; i++) {
    const val = grid[i] ?? 0;
    if (!Number.isInteger(val) || val < 0 || val > 9) return null;
    if (val === 0) emptyCount++;
  }

  if (emptyCount === 0 || emptyCount > maxEmptyCells) return null;
  if (analyzeBoard(grid).conflictCells.size > 0) return null;

  const sim = grid.slice();
  const cands = new Int32Array(81);

  for (let i = 0; i < 81; i++) {
    if ((sim[i] ?? 0) !== 0) continue;
    let used = 0;
    for (const peer of PEERS[i] ?? []) {
      const pv = sim[peer] ?? 0;
      if (pv !== 0) used |= DIGIT_BIT[pv] ?? 0;
    }
    const mask = ALL_CANDIDATES & ~used;
    if (mask === 0) return null;
    cands[i] = mask;
  }

  let remaining = emptyCount;
  while (remaining > 0) {
    let progressed = false;
    for (let i = 0; i < 81; i++) {
      if ((sim[i] ?? 0) !== 0) continue;
      const mask = cands[i] ?? 0;
      if ((POPCOUNT_512[mask] ?? 0) !== 1) continue;

      const digit = LOWEST_DIGIT_512[mask] ?? 0;
      if (digit === 0) return null;
      const bit = DIGIT_BIT[digit] ?? 0;

      sim[i] = digit;
      cands[i] = 0;
      remaining--;
      progressed = true;

      for (const peer of PEERS[i] ?? []) {
        if ((sim[peer] ?? 0) !== 0) continue;
        const nextMask = (cands[peer] ?? 0) & ~bit;
        if (nextMask === 0) return null;
        cands[peer] = nextMask;
      }
    }
    if (!progressed) return null;
  }

  return isBoardSolved(sim) ? sim : null;
}
