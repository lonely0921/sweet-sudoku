import {
  ALL_CANDIDATES,
  CELL_BOX,
  CELL_COL,
  CELL_ROW,
  DIGIT_BIT,
  POPCOUNT_512,
  maskToDigits,
} from './constants.ts';
import { shuffle } from './prng.ts';
import type { Grid } from './types.ts';

interface SolverState {
  board: Int32Array;
  rowUsed: Int32Array;
  colUsed: Int32Array;
  boxUsed: Int32Array;
}

function buildState(grid: readonly number[]): SolverState | null {
  if (grid.length !== 81) return null;

  const board = new Int32Array(81);
  const rowUsed = new Int32Array(9);
  const colUsed = new Int32Array(9);
  const boxUsed = new Int32Array(9);

  for (let i = 0; i < 81; i++) {
    const val = grid[i] ?? 0;
    if (!Number.isInteger(val) || val < 0 || val > 9) {
      return null;
    }
    board[i] = val;
    if (val === 0) continue;

    const bit = DIGIT_BIT[val] ?? 0;
    const r = CELL_ROW[i] ?? 0;
    const c = CELL_COL[i] ?? 0;
    const b = CELL_BOX[i] ?? 0;

    if (
      ((rowUsed[r] ?? 0) & bit) !== 0 ||
      ((colUsed[c] ?? 0) & bit) !== 0 ||
      ((boxUsed[b] ?? 0) & bit) !== 0
    ) {
      return null;
    }

    rowUsed[r] = (rowUsed[r] ?? 0) | bit;
    colUsed[c] = (colUsed[c] ?? 0) | bit;
    boxUsed[b] = (boxUsed[b] ?? 0) | bit;
  }

  return { board, rowUsed, colUsed, boxUsed };
}

function findNextCell(state: SolverState): { index: number; mask: number } | null {
  let bestIdx = -1;
  let bestMask = 0;
  let bestCount = 10;

  for (let i = 0; i < 81; i++) {
    if ((state.board[i] ?? 0) !== 0) continue;
    const r = CELL_ROW[i] ?? 0;
    const c = CELL_COL[i] ?? 0;
    const b = CELL_BOX[i] ?? 0;
    const used = (state.rowUsed[r] ?? 0) | (state.colUsed[c] ?? 0) | (state.boxUsed[b] ?? 0);
    const mask = ALL_CANDIDATES & ~used;
    const count = POPCOUNT_512[mask] ?? 0;
    if (count === 0) {
      return { index: i, mask: 0 };
    }
    if (count < bestCount) {
      bestCount = count;
      bestIdx = i;
      bestMask = mask;
      if (count === 1) break;
    }
  }

  if (bestIdx === -1) return null;
  return { index: bestIdx, mask: bestMask };
}

export function isValidGrid(grid: readonly number[]): boolean {
  return buildState(grid) !== null;
}

export function solve(grid: readonly number[], rng?: () => number): Grid | null {
  const state = buildState(grid);
  if (!state) return null;

  const backtrack = (): boolean => {
    const next = findNextCell(state);
    if (!next) return true;
    if (next.mask === 0) return false;

    const { index, mask } = next;
    const r = CELL_ROW[index] ?? 0;
    const c = CELL_COL[index] ?? 0;
    const b = CELL_BOX[index] ?? 0;

    const digits = maskToDigits(mask);
    if (rng) {
      shuffle(digits, rng);
    }

    for (const d of digits) {
      const bit = DIGIT_BIT[d] ?? 0;
      state.board[index] = d;
      state.rowUsed[r] = (state.rowUsed[r] ?? 0) | bit;
      state.colUsed[c] = (state.colUsed[c] ?? 0) | bit;
      state.boxUsed[b] = (state.boxUsed[b] ?? 0) | bit;

      if (backtrack()) return true;

      state.board[index] = 0;
      state.rowUsed[r] = (state.rowUsed[r] ?? 0) & ~bit;
      state.colUsed[c] = (state.colUsed[c] ?? 0) & ~bit;
      state.boxUsed[b] = (state.boxUsed[b] ?? 0) & ~bit;
    }

    return false;
  };

  if (!backtrack()) return null;
  return Array.from(state.board);
}

export function countSolutions(grid: readonly number[], limit = 2): number {
  if (limit <= 0) return 0;
  const state = buildState(grid);
  if (!state) return 0;

  let found = 0;

  const search = (): void => {
    if (found >= limit) return;

    const next = findNextCell(state);
    if (!next) {
      found++;
      return;
    }
    if (next.mask === 0) return;

    const { index, mask } = next;
    const r = CELL_ROW[index] ?? 0;
    const c = CELL_COL[index] ?? 0;
    const b = CELL_BOX[index] ?? 0;

    for (let d = 1; d <= 9; d++) {
      const bit = DIGIT_BIT[d] ?? 0;
      if ((mask & bit) === 0) continue;

      state.board[index] = d;
      state.rowUsed[r] = (state.rowUsed[r] ?? 0) | bit;
      state.colUsed[c] = (state.colUsed[c] ?? 0) | bit;
      state.boxUsed[b] = (state.boxUsed[b] ?? 0) | bit;

      search();

      state.board[index] = 0;
      state.rowUsed[r] = (state.rowUsed[r] ?? 0) & ~bit;
      state.colUsed[c] = (state.colUsed[c] ?? 0) & ~bit;
      state.boxUsed[b] = (state.boxUsed[b] ?? 0) & ~bit;

      if (found >= limit) return;
    }
  };

  search();
  return found;
}

export function hasUniqueSolution(grid: readonly number[]): boolean {
  return countSolutions(grid, 2) === 1;
}
