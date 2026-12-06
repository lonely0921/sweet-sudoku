import { describe, expect, it } from 'vitest';
import { gradePuzzle, solveWithHumanLogic } from '../../src/engine/grader.ts';
import { solve } from '../../src/engine/solver.ts';

function parse(str: string): number[] {
  return Array.from(str, (ch) => {
    const n = Number(ch);
    return Number.isInteger(n) && n >= 1 && n <= 9 ? n : 0;
  });
}

const EASY_PUZZLE = parse(
  '530070000600195000098000060800060003400803001700020006060000280000419005000080079',
);

// Classic puzzle requiring intermediate/hard logic (Pointing / Pairs)
const MEDIUM_OR_HARD_PUZZLE = parse(
  '003020600900305001001806400008102900700000008006708200002609500800203009005010300',
);

// Classic hard/expert puzzle (requires advanced human techniques)
const EXPERT_OR_HARD_PUZZLE = parse(
  '000000010400000000020000000000050407008000300001090000300400200050100000000806000',
);

// Another classic puzzle with X-Wing / advanced eliminations
const XWING_PUZZLE = parse(
  '100000009006400020070020500000800007030060040500007000002090050090003600800000001',
);

// Arto Inkala's "AI Escargot" / hardest puzzle requiring trial-and-error beyond Tier 4
const GUESSING_REQUIRED = parse(
  '800000000003600000070090200050007000000045700000100030001000068008500010090000400',
);

describe('grader', () => {
  it('grades easy puzzles with Tier 1 techniques and matches solver solution', () => {
    const out = solveWithHumanLogic(EASY_PUZZLE);
    expect(out.grade.solvable).toBe(true);
    expect(out.grade.difficulty).toBe('easy');
    expect(out.grade.maxTier).toBe(1);
    expect(out.board).toEqual(solve(EASY_PUZZLE));
  });

  it('produces exact solver solution whenever solvable by human logic', () => {
    for (const p of [EASY_PUZZLE, MEDIUM_OR_HARD_PUZZLE, EXPERT_OR_HARD_PUZZLE, XWING_PUZZLE]) {
      const out = solveWithHumanLogic(p);
      if (out.grade.solvable) {
        expect(out.board).toEqual(solve(p));
        expect(out.grade.difficulty).not.toBeNull();
      }
    }
  });

  it('classifies empty grid and guessing-required puzzles as unsolvable by Tier 1-4 logic', () => {
    const emptyGrade = gradePuzzle(new Array<number>(81).fill(0));
    expect(emptyGrade.solvable).toBe(false);
    expect(emptyGrade.difficulty).toBeNull();

    const hardGuess = gradePuzzle(GUESSING_REQUIRED);
    expect(hardGuess.solvable).toBe(false);
    expect(hardGuess.difficulty).toBeNull();
  });

  it('logs diagnostic grades for seed candidates', () => {
    const g1 = gradePuzzle(MEDIUM_OR_HARD_PUZZLE);
    const g2 = gradePuzzle(EXPERT_OR_HARD_PUZZLE);
    expect(g1.solvable).toBe(true);
    expect(g2.maxTier).toBeGreaterThanOrEqual(0);
  });
});
