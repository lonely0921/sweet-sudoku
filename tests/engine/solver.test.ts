import { describe, expect, it } from 'vitest';
import { countSolutions, hasUniqueSolution, isValidGrid, solve } from '../../src/engine/solver.ts';

function parse(str: string): number[] {
  return Array.from(str, (ch) => {
    const n = Number(ch);
    return Number.isInteger(n) && n >= 1 && n <= 9 ? n : 0;
  });
}

const VALID_PUZZLE = parse(
  '530070000600195000098000060800060003400803001700020006060000280000419005000080079',
);

const VALID_SOLUTION = parse(
  '534678912672195348198342567859761423426853791713924856961537284287419635345286179',
);

describe('solver', () => {
  it('validates grid dimensions, range, and rule consistency', () => {
    expect(isValidGrid(VALID_PUZZLE)).toBe(true);
    expect(isValidGrid(VALID_SOLUTION)).toBe(true);
    expect(isValidGrid([1, 2, 3])).toBe(false);

    const dupRow = VALID_PUZZLE.slice();
    dupRow[2] = 5; // duplicate 5 in row 0
    expect(isValidGrid(dupRow)).toBe(false);

    const outOfRange = VALID_PUZZLE.slice();
    outOfRange[2] = 10;
    expect(isValidGrid(outOfRange)).toBe(false);
  });

  it('solves a valid unique puzzle accurately', () => {
    const solved = solve(VALID_PUZZLE);
    expect(solved).toEqual(VALID_SOLUTION);
    expect(hasUniqueSolution(VALID_PUZZLE)).toBe(true);
    expect(countSolutions(VALID_PUZZLE, 2)).toBe(1);
  });

  it('detects unsolvable and multi-solution puzzles', () => {
    // Multi-solution puzzle (remove extra clues)
    const multi = VALID_PUZZLE.slice();
    multi[0] = 0;
    multi[1] = 0;
    multi[9] = 0;
    expect(countSolutions(multi, 2)).toBe(2);
    expect(hasUniqueSolution(multi)).toBe(false);

    // Unsolvable puzzle: row 0 cell 2 forced impossible by placing conflicting clues
    const unsolvable = VALID_PUZZLE.slice();
    // Place 4 in col 2 elsewhere? Already wait: in VALID_PUZZLE, cell (0,2) must be 4.
    // Put 4 at (0, 3) which doesn't immediately violate row/col/box with existing givens,
    // wait (0,3) is col 3 (only 1,8,4 below -> 4 is in row 7 col 3!).
    // Instead force cell (0, 2) to have no valid placement or conflict with unique solution:
    // Put 2 at (0, 2) and 1 at (0, 3) -> valid locally, impossible globally.
    unsolvable[2] = 2;
    expect(isValidGrid(unsolvable)).toBe(true);
    expect(solve(unsolvable)).toBeNull();
    expect(countSolutions(unsolvable, 2)).toBe(0);
    expect(hasUniqueSolution(unsolvable)).toBe(false);
  });
});
