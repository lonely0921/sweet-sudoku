import { describe, expect, it } from 'vitest';
import {
  analyzeBoard,
  checkErrorsAgainstSolution,
  computeNakedSingleAutoFinish,
  getCompletedUnits,
  getRemainingCount,
  isBoardSolved,
  isDigitCompleted,
} from '../../src/engine/conflicts.ts';

function parse(str: string): number[] {
  return Array.from(str, (ch) => Number(ch));
}

const SOLVED_BOARD = parse(
  '534678912672195348198342567859761423426853791713924856961537284287419635345286179',
);

describe('conflicts (non-spoiler rule analysis)', () => {
  it('flags all conflicting cells in row, column, and box', () => {
    const grid = new Array<number>(81).fill(0);
    grid[0] = 5; // (0,0)
    grid[4] = 5; // (0,4) same row
    grid[27] = 5; // (3,0) same col
    grid[10] = 5; // (1,1) same box as (0,0)

    const report = analyzeBoard(grid);
    expect(report.conflictCells).toEqual(new Set([0, 4, 27, 10]));
    expect(report.conflictingDigits).toEqual(new Set([5]));
    expect(report.digitCounts[5]).toBe(4);
  });

  it('enforces non-spoiler digit completion and remaining count invariants', () => {
    // Put 9 copies of digit 5 on the board with a conflict (never leaks solution!)
    const grid = new Array<number>(81).fill(0);
    for (let r = 0; r < 9; r++) {
      grid[r * 9] = 5; // 9 copies all in col 0 -> conflicting!
    }

    const report = analyzeBoard(grid);
    expect(getRemainingCount(report, 5)).toBe(0);
    expect(isDigitCompleted(report, 5)).toBe(false);

    // Non-conflicting 9 copies of digit 5 (even on an incomplete board)
    const clean = new Array<number>(81).fill(0);
    const cols = [0, 3, 6, 1, 4, 7, 2, 5, 8];
    for (let r = 0; r < 9; r++) {
      clean[r * 9 + (cols[r] ?? 0)] = 5;
    }
    const cleanReport = analyzeBoard(clean);
    expect(getRemainingCount(cleanReport, 5)).toBe(0);
    expect(isDigitCompleted(cleanReport, 5)).toBe(true);
  });

  it('detects solved boards and completed rows/cols/boxes accurately', () => {
    expect(isBoardSolved(SOLVED_BOARD)).toBe(true);
    expect(getCompletedUnits(SOLVED_BOARD)).toEqual({
      rows: [0, 1, 2, 3, 4, 5, 6, 7, 8],
      cols: [0, 1, 2, 3, 4, 5, 6, 7, 8],
      boxes: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    });

    // Full board with swapped values -> conflict -> NOT solved
    const brokenFull = SOLVED_BOARD.slice();
    brokenFull[0] = 3;
    expect(isBoardSolved(brokenFull)).toBe(false);
  });

  it('checks errors on-demand only on user-filled cells', () => {
    const givens = SOLVED_BOARD.map((v, i) => (i < 40 ? v : 0));
    const playerGrid = givens.slice();
    playerGrid[40] = SOLVED_BOARD[40]!; // correct
    playerGrid[41] = ((SOLVED_BOARD[41]! % 9) + 1); // wrong

    const errors = checkErrorsAgainstSolution(playerGrid, givens, SOLVED_BOARD);
    expect(errors).toEqual([41]);
  });

  it('auto-finishes endgame boards solvable purely via Naked Singles without reading solution', () => {
    const endgame = SOLVED_BOARD.slice();
    // Clear 5 scattered cells that each resolve as immediate Naked Singles
    const clearIndices = [0, 10, 20, 40, 80];
    for (const idx of clearIndices) {
      endgame[idx] = 0;
    }

    expect(computeNakedSingleAutoFinish(endgame)).toEqual(SOLVED_BOARD);

    // Returns null if a rule conflict exists
    const conflicted = endgame.slice();
    conflicted[1] = conflicted[2]!;
    expect(computeNakedSingleAutoFinish(conflicted)).toBeNull();

    // Returns null if more than maxEmptyCells remain empty
    expect(computeNakedSingleAutoFinish(endgame, 3)).toBeNull();

    // Returns null when remaining cells (<= 20) have no Naked Singles (clearing rows 0 & 1 -> 2 choices per column)
    const stalled = SOLVED_BOARD.slice();
    for (let idx = 0; idx < 18; idx++) stalled[idx] = 0;
    expect(computeNakedSingleAutoFinish(stalled)).toBeNull();
  });
});
