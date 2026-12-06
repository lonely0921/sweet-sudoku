import {
  ALL_CANDIDATES,
  ALL_UNITS,
  BOXES,
  CELL_BOX,
  CELL_COL,
  CELL_ROW,
  COLS,
  DIGIT_BIT,
  LOWEST_DIGIT_512,
  PEERS,
  POPCOUNT_512,
  ROWS,
  arePeers,
  maskToDigits,
} from './constants.ts';
import { isValidGrid } from './solver.ts';
import type {
  Difficulty,
  GradeResult,
  Grid,
  TechniqueCounts,
  TechniqueName,
} from './types.ts';

const TECHNIQUE_WEIGHTS: Record<TechniqueName, { tier: 1 | 2 | 3 | 4; weight: number }> = {
  nakedSingle: { tier: 1, weight: 1 },
  hiddenSingleBox: { tier: 1, weight: 2 },
  hiddenSingleLine: { tier: 2, weight: 5 },
  pointing: { tier: 2, weight: 12 },
  boxLine: { tier: 2, weight: 14 },
  nakedPair: { tier: 3, weight: 25 },
  hiddenPair: { tier: 3, weight: 30 },
  nakedTriple: { tier: 4, weight: 55 },
  hiddenTriple: { tier: 4, weight: 65 },
  xWing: { tier: 4, weight: 80 },
  xyWing: { tier: 4, weight: 95 },
  simpleColoring: { tier: 4, weight: 110 },
};

function createEmptyCounts(): TechniqueCounts {
  return {
    nakedSingle: 0,
    hiddenSingleBox: 0,
    hiddenSingleLine: 0,
    pointing: 0,
    boxLine: 0,
    nakedPair: 0,
    hiddenPair: 0,
    nakedTriple: 0,
    hiddenTriple: 0,
    xWing: 0,
    xyWing: 0,
    simpleColoring: 0,
  };
}

interface HumanSolverContext {
  board: Int32Array;
  cands: Int32Array;
  remaining: number;
}

function initContext(puzzle: readonly number[]): HumanSolverContext | null {
  if (!isValidGrid(puzzle)) return null;
  const board = new Int32Array(puzzle);
  const cands = new Int32Array(81);
  let remaining = 0;

  for (let i = 0; i < 81; i++) {
    if ((board[i] ?? 0) !== 0) {
      cands[i] = 0;
      continue;
    }
    remaining++;
    let used = 0;
    for (const peer of PEERS[i] ?? []) {
      const pv = board[peer] ?? 0;
      if (pv !== 0) {
        used |= DIGIT_BIT[pv] ?? 0;
      }
    }
    const mask = ALL_CANDIDATES & ~used;
    if (mask === 0) return null;
    cands[i] = mask;
  }

  return { board, cands, remaining };
}

function placeDigit(ctx: HumanSolverContext, idx: number, digit: number): boolean {
  if ((ctx.board[idx] ?? 0) !== 0) return false;
  const bit = DIGIT_BIT[digit] ?? 0;
  ctx.board[idx] = digit;
  ctx.cands[idx] = 0;
  ctx.remaining--;

  for (const peer of PEERS[idx] ?? []) {
    if ((ctx.board[peer] ?? 0) !== 0) continue;
    const nextMask = (ctx.cands[peer] ?? 0) & ~bit;
    if (nextMask === 0) return false;
    ctx.cands[peer] = nextMask;
  }
  return true;
}

function eliminateMask(ctx: HumanSolverContext, idx: number, maskToRemove: number): boolean {
  if ((ctx.board[idx] ?? 0) !== 0) return false;
  const current = ctx.cands[idx] ?? 0;
  const removed = current & maskToRemove;
  if (removed === 0) return false;
  ctx.cands[idx] = current & ~maskToRemove;
  return true;
}

function hasContradiction(ctx: HumanSolverContext): boolean {
  for (let i = 0; i < 81; i++) {
    if ((ctx.board[i] ?? 0) === 0 && (ctx.cands[i] ?? 0) === 0) {
      return true;
    }
  }
  return false;
}

// Tier 1: Naked Single
function applyNakedSingle(ctx: HumanSolverContext): boolean {
  for (let i = 0; i < 81; i++) {
    if ((ctx.board[i] ?? 0) !== 0) continue;
    const mask = ctx.cands[i] ?? 0;
    if ((POPCOUNT_512[mask] ?? 0) === 1) {
      const digit = LOWEST_DIGIT_512[mask] ?? 0;
      if (digit !== 0 && placeDigit(ctx, i, digit)) {
        return true;
      }
    }
  }
  return false;
}

function findHiddenSingleInUnits(
  ctx: HumanSolverContext,
  units: readonly (readonly number[])[],
): boolean {
  for (const unit of units) {
    for (let d = 1; d <= 9; d++) {
      const bit = DIGIT_BIT[d] ?? 0;
      let target = -1;
      let count = 0;
      for (const idx of unit) {
        if ((ctx.board[idx] ?? 0) === d) {
          count = 0;
          break;
        }
        if ((ctx.board[idx] ?? 0) === 0 && ((ctx.cands[idx] ?? 0) & bit) !== 0) {
          target = idx;
          count++;
          if (count > 1) break;
        }
      }
      if (count === 1 && target !== -1) {
        if (placeDigit(ctx, target, d)) {
          return true;
        }
      }
    }
  }
  return false;
}

// Tier 1: Hidden Single in Box
function applyHiddenSingleBox(ctx: HumanSolverContext): boolean {
  return findHiddenSingleInUnits(ctx, BOXES);
}

// Tier 2: Hidden Single in Row or Column
function applyHiddenSingleLine(ctx: HumanSolverContext): boolean {
  return findHiddenSingleInUnits(ctx, ROWS) || findHiddenSingleInUnits(ctx, COLS);
}

// Tier 2: Pointing Pairs / Triples (Box -> Row/Col)
function applyPointing(ctx: HumanSolverContext): boolean {
  for (let b = 0; b < 9; b++) {
    const boxCells = BOXES[b] ?? [];
    for (let d = 1; d <= 9; d++) {
      const bit = DIGIT_BIT[d] ?? 0;
      const positions: number[] = [];
      for (const idx of boxCells) {
        if ((ctx.board[idx] ?? 0) === 0 && ((ctx.cands[idx] ?? 0) & bit) !== 0) {
          positions.push(idx);
        }
      }
      if (positions.length < 2 || positions.length > 3) continue;

      const first = positions[0];
      if (first === undefined) continue;
      const r0 = CELL_ROW[first] ?? 0;
      const c0 = CELL_COL[first] ?? 0;
      const sameRow = positions.every((p) => CELL_ROW[p] === r0);
      const sameCol = positions.every((p) => CELL_COL[p] === c0);

      let changed = false;
      if (sameRow) {
        for (const idx of ROWS[r0] ?? []) {
          if (CELL_BOX[idx] !== b && eliminateMask(ctx, idx, bit)) {
            changed = true;
          }
        }
      }
      if (sameCol) {
        for (const idx of COLS[c0] ?? []) {
          if (CELL_BOX[idx] !== b && eliminateMask(ctx, idx, bit)) {
            changed = true;
          }
        }
      }
      if (changed) return true;
    }
  }
  return false;
}

// Tier 2: Box-Line Reduction / Claiming (Row/Col -> Box)
function applyBoxLine(ctx: HumanSolverContext): boolean {
  const lineGroups = [ROWS, COLS];
  for (const lines of lineGroups) {
    for (const lineCells of lines) {
      for (let d = 1; d <= 9; d++) {
        const bit = DIGIT_BIT[d] ?? 0;
        const positions: number[] = [];
        for (const idx of lineCells) {
          if ((ctx.board[idx] ?? 0) === 0 && ((ctx.cands[idx] ?? 0) & bit) !== 0) {
            positions.push(idx);
          }
        }
        if (positions.length < 2 || positions.length > 3) continue;

        const first = positions[0];
        if (first === undefined) continue;
        const box0 = CELL_BOX[first] ?? 0;
        if (!positions.every((p) => CELL_BOX[p] === box0)) continue;

        const lineSet = new Set(lineCells);
        let changed = false;
        for (const idx of BOXES[box0] ?? []) {
          if (!lineSet.has(idx) && eliminateMask(ctx, idx, bit)) {
            changed = true;
          }
        }
        if (changed) return true;
      }
    }
  }
  return false;
}

// Tier 3: Naked Pair
function applyNakedPair(ctx: HumanSolverContext): boolean {
  for (const unit of ALL_UNITS) {
    const pairCells: number[] = [];
    for (const idx of unit.cells) {
      if ((ctx.board[idx] ?? 0) === 0 && (POPCOUNT_512[ctx.cands[idx] ?? 0] ?? 0) === 2) {
        pairCells.push(idx);
      }
    }
    for (let i = 0; i < pairCells.length; i++) {
      const a = pairCells[i];
      if (a === undefined) continue;
      const mask = ctx.cands[a] ?? 0;
      for (let j = i + 1; j < pairCells.length; j++) {
        const b = pairCells[j];
        if (b === undefined) continue;
        if ((ctx.cands[b] ?? 0) !== mask) continue;

        let changed = false;
        for (const idx of unit.cells) {
          if (idx !== a && idx !== b && eliminateMask(ctx, idx, mask)) {
            changed = true;
          }
        }
        if (changed) return true;
      }
    }
  }
  return false;
}

// Tier 3: Hidden Pair
function applyHiddenPair(ctx: HumanSolverContext): boolean {
  for (const unit of ALL_UNITS) {
    const digitCells: number[][] = Array.from({ length: 10 }, () => []);
    for (const idx of unit.cells) {
      if ((ctx.board[idx] ?? 0) !== 0) continue;
      const mask = ctx.cands[idx] ?? 0;
      for (let d = 1; d <= 9; d++) {
        if ((mask & (DIGIT_BIT[d] ?? 0)) !== 0) {
          digitCells[d]?.push(idx);
        }
      }
    }

    for (let d1 = 1; d1 <= 8; d1++) {
      const cells1 = digitCells[d1];
      if (!cells1 || cells1.length !== 2) continue;
      for (let d2 = d1 + 1; d2 <= 9; d2++) {
        const cells2 = digitCells[d2];
        if (!cells2 || cells2.length !== 2) continue;
        if (cells1[0] !== cells2[0] || cells1[1] !== cells2[1]) continue;

        const keepMask = (DIGIT_BIT[d1] ?? 0) | (DIGIT_BIT[d2] ?? 0);
        const removeMask = ALL_CANDIDATES & ~keepMask;
        let changed = false;
        for (const target of cells1) {
          if (eliminateMask(ctx, target, removeMask)) {
            changed = true;
          }
        }
        if (changed) return true;
      }
    }
  }
  return false;
}

// Tier 4: Naked Triple
function applyNakedTriple(ctx: HumanSolverContext): boolean {
  for (const unit of ALL_UNITS) {
    const eligible: number[] = [];
    for (const idx of unit.cells) {
      if ((ctx.board[idx] ?? 0) !== 0) continue;
      const cnt = POPCOUNT_512[ctx.cands[idx] ?? 0] ?? 0;
      if (cnt >= 2 && cnt <= 3) {
        eligible.push(idx);
      }
    }
    if (eligible.length < 3) continue;

    for (let i = 0; i < eligible.length - 2; i++) {
      const a = eligible[i]!;
      for (let j = i + 1; j < eligible.length - 1; j++) {
        const b = eligible[j]!;
        const ab = (ctx.cands[a] ?? 0) | (ctx.cands[b] ?? 0);
        if ((POPCOUNT_512[ab] ?? 0) > 3) continue;

        for (let k = j + 1; k < eligible.length; k++) {
          const c = eligible[k]!;
          const unionMask = ab | (ctx.cands[c] ?? 0);
          if ((POPCOUNT_512[unionMask] ?? 0) !== 3) continue;

          let changed = false;
          for (const idx of unit.cells) {
            if (idx !== a && idx !== b && idx !== c && eliminateMask(ctx, idx, unionMask)) {
              changed = true;
            }
          }
          if (changed) return true;
        }
      }
    }
  }
  return false;
}

// Tier 4: Hidden Triple
function applyHiddenTriple(ctx: HumanSolverContext): boolean {
  for (const unit of ALL_UNITS) {
    const digitCells: number[][] = Array.from({ length: 10 }, () => []);
    for (const idx of unit.cells) {
      if ((ctx.board[idx] ?? 0) !== 0) continue;
      const mask = ctx.cands[idx] ?? 0;
      for (let d = 1; d <= 9; d++) {
        if ((mask & (DIGIT_BIT[d] ?? 0)) !== 0) {
          digitCells[d]?.push(idx);
        }
      }
    }

    const candidatesDigits: number[] = [];
    for (let d = 1; d <= 9; d++) {
      const len = digitCells[d]?.length ?? 0;
      if (len >= 2 && len <= 3) {
        candidatesDigits.push(d);
      }
    }
    if (candidatesDigits.length < 3) continue;

    for (let i = 0; i < candidatesDigits.length - 2; i++) {
      const d1 = candidatesDigits[i]!;
      for (let j = i + 1; j < candidatesDigits.length - 1; j++) {
        const d2 = candidatesDigits[j]!;
        for (let k = j + 1; k < candidatesDigits.length; k++) {
          const d3 = candidatesDigits[k]!;

          const cellSet = new Set<number>([
            ...(digitCells[d1] ?? []),
            ...(digitCells[d2] ?? []),
            ...(digitCells[d3] ?? []),
          ]);
          if (cellSet.size !== 3) continue;

          const keepMask =
            (DIGIT_BIT[d1] ?? 0) | (DIGIT_BIT[d2] ?? 0) | (DIGIT_BIT[d3] ?? 0);
          const removeMask = ALL_CANDIDATES & ~keepMask;
          let changed = false;
          for (const target of cellSet) {
            if (eliminateMask(ctx, target, removeMask)) {
              changed = true;
            }
          }
          if (changed) return true;
        }
      }
    }
  }
  return false;
}

// Tier 4: X-Wing (row-based and column-based)
function applyXWing(ctx: HumanSolverContext): boolean {
  for (let d = 1; d <= 9; d++) {
    const bit = DIGIT_BIT[d] ?? 0;

    // Row-based X-Wing
    const rowPairs: Array<{ row: number; c1: number; c2: number }> = [];
    for (let r = 0; r < 9; r++) {
      const colsWithD: number[] = [];
      for (const idx of ROWS[r] ?? []) {
        if ((ctx.board[idx] ?? 0) === 0 && ((ctx.cands[idx] ?? 0) & bit) !== 0) {
          colsWithD.push(CELL_COL[idx] ?? 0);
        }
      }
      if (colsWithD.length === 2) {
        rowPairs.push({ row: r, c1: colsWithD[0]!, c2: colsWithD[1]! });
      }
    }

    for (let i = 0; i < rowPairs.length; i++) {
      const a = rowPairs[i]!;
      for (let j = i + 1; j < rowPairs.length; j++) {
        const b = rowPairs[j]!;
        if (a.c1 !== b.c1 || a.c2 !== b.c2) continue;

        let changed = false;
        for (const colIdx of [a.c1, a.c2]) {
          for (const cell of COLS[colIdx] ?? []) {
            const r = CELL_ROW[cell] ?? 0;
            if (r !== a.row && r !== b.row && eliminateMask(ctx, cell, bit)) {
              changed = true;
            }
          }
        }
        if (changed) return true;
      }
    }

    // Column-based X-Wing
    const colPairs: Array<{ col: number; r1: number; r2: number }> = [];
    for (let c = 0; c < 9; c++) {
      const rowsWithD: number[] = [];
      for (const idx of COLS[c] ?? []) {
        if ((ctx.board[idx] ?? 0) === 0 && ((ctx.cands[idx] ?? 0) & bit) !== 0) {
          rowsWithD.push(CELL_ROW[idx] ?? 0);
        }
      }
      if (rowsWithD.length === 2) {
        colPairs.push({ col: c, r1: rowsWithD[0]!, r2: rowsWithD[1]! });
      }
    }

    for (let i = 0; i < colPairs.length; i++) {
      const a = colPairs[i]!;
      for (let j = i + 1; j < colPairs.length; j++) {
        const b = colPairs[j]!;
        if (a.r1 !== b.r1 || a.r2 !== b.r2) continue;

        let changed = false;
        for (const rowIdx of [a.r1, a.r2]) {
          for (const cell of ROWS[rowIdx] ?? []) {
            const c = CELL_COL[cell] ?? 0;
            if (c !== a.col && c !== b.col && eliminateMask(ctx, cell, bit)) {
              changed = true;
            }
          }
        }
        if (changed) return true;
      }
    }
  }
  return false;
}

// Tier 4: XY-Wing
function applyXYWing(ctx: HumanSolverContext): boolean {
  const bivalues: number[] = [];
  for (let i = 0; i < 81; i++) {
    if ((ctx.board[i] ?? 0) === 0 && (POPCOUNT_512[ctx.cands[i] ?? 0] ?? 0) === 2) {
      bivalues.push(i);
    }
  }
  if (bivalues.length < 3) return false;

  for (const pivot of bivalues) {
    const pivotMask = ctx.cands[pivot] ?? 0;
    const pivotDigits = maskToDigits(pivotMask);
    const x = pivotDigits[0]!;
    const y = pivotDigits[1]!;
    const xBit = DIGIT_BIT[x] ?? 0;
    const yBit = DIGIT_BIT[y] ?? 0;

    const xWings: number[] = [];
    const yWings: number[] = [];

    for (const candCell of bivalues) {
      if (candCell === pivot || !arePeers(pivot, candCell)) continue;
      const m = ctx.cands[candCell] ?? 0;
      if (m === pivotMask) continue;
      const hasX = (m & xBit) !== 0;
      const hasY = (m & yBit) !== 0;
      if (hasX && !hasY) xWings.push(candCell);
      else if (hasY && !hasX) yWings.push(candCell);
    }

    for (const wx of xWings) {
      const zBit1 = (ctx.cands[wx] ?? 0) & ~xBit;
      for (const wy of yWings) {
        if (wx === wy) continue;
        const zBit2 = (ctx.cands[wy] ?? 0) & ~yBit;
        if (zBit1 === 0 || zBit1 !== zBit2) continue;

        let changed = false;
        for (const target of PEERS[wx] ?? []) {
          if (
            target !== pivot &&
            target !== wy &&
            arePeers(target, wy) &&
            eliminateMask(ctx, target, zBit1)
          ) {
            changed = true;
          }
        }
        if (changed) return true;
      }
    }
  }

  return false;
}

// Tier 4: Simple Coloring (Color Wrap & Color Trap on conjugate chains)
function applySimpleColoring(ctx: HumanSolverContext): boolean {
  for (let d = 1; d <= 9; d++) {
    const bit = DIGIT_BIT[d] ?? 0;
    const adj = new Map<number, Set<number>>();

    for (const unit of ALL_UNITS) {
      const cellsWithD: number[] = [];
      for (const idx of unit.cells) {
        if ((ctx.board[idx] ?? 0) === 0 && ((ctx.cands[idx] ?? 0) & bit) !== 0) {
          cellsWithD.push(idx);
        }
      }
      if (cellsWithD.length === 2) {
        const a = cellsWithD[0]!;
        const b = cellsWithD[1]!;
        if (!adj.has(a)) adj.set(a, new Set());
        if (!adj.has(b)) adj.set(b, new Set());
        adj.get(a)!.add(b);
        adj.get(b)!.add(a);
      }
    }

    if (adj.size < 2) continue;

    const visited = new Set<number>();
    for (const start of adj.keys()) {
      if (visited.has(start)) continue;

      const colorMap = new Map<number, 0 | 1>();
      const queue: number[] = [start];
      colorMap.set(start, 0);
      visited.add(start);
      let isBipartite = true;

      for (let head = 0; head < queue.length; head++) {
        const curr = queue[head]!;
        const currColor = colorMap.get(curr)!;
        const nextColor: 0 | 1 = currColor === 0 ? 1 : 0;

        for (const neighbor of adj.get(curr) ?? []) {
          if (!colorMap.has(neighbor)) {
            colorMap.set(neighbor, nextColor);
            visited.add(neighbor);
            queue.push(neighbor);
          } else if (colorMap.get(neighbor) === currColor) {
            isBipartite = false;
          }
        }
      }

      if (!isBipartite || colorMap.size < 2) continue;

      const color0: number[] = [];
      const color1: number[] = [];
      for (const [cell, col] of colorMap) {
        if (col === 0) color0.push(cell);
        else color1.push(cell);
      }

      // Rule 1 (Color Wrap): two cells of the same color see each other -> that color is false
      const findFalseColor = (group: number[]): boolean => {
        for (let i = 0; i < group.length; i++) {
          for (let j = i + 1; j < group.length; j++) {
            if (arePeers(group[i]!, group[j]!)) return true;
          }
        }
        return false;
      };

      if (findFalseColor(color0)) {
        let changed = false;
        for (const cell of color0) {
          if (eliminateMask(ctx, cell, bit)) changed = true;
        }
        if (changed) return true;
      }

      if (findFalseColor(color1)) {
        let changed = false;
        for (const cell of color1) {
          if (eliminateMask(ctx, cell, bit)) changed = true;
        }
        if (changed) return true;
      }

      // Rule 2 (Color Trap): external cell seeing both color0 and color1 cannot hold d
      let changed = false;
      for (let i = 0; i < 81; i++) {
        if ((ctx.board[i] ?? 0) !== 0 || ((ctx.cands[i] ?? 0) & bit) === 0 || colorMap.has(i)) {
          continue;
        }
        const sees0 = color0.some((c) => arePeers(i, c));
        if (!sees0) continue;
        const sees1 = color1.some((c) => arePeers(i, c));
        if (sees1 && eliminateMask(ctx, i, bit)) {
          changed = true;
        }
      }
      if (changed) return true;
    }
  }
  return false;
}

const TECHNIQUE_STEPS: ReadonlyArray<{
  name: TechniqueName;
  apply: (ctx: HumanSolverContext) => boolean;
}> = [
  { name: 'nakedSingle', apply: applyNakedSingle },
  { name: 'hiddenSingleBox', apply: applyHiddenSingleBox },
  { name: 'hiddenSingleLine', apply: applyHiddenSingleLine },
  { name: 'pointing', apply: applyPointing },
  { name: 'boxLine', apply: applyBoxLine },
  { name: 'nakedPair', apply: applyNakedPair },
  { name: 'hiddenPair', apply: applyHiddenPair },
  { name: 'nakedTriple', apply: applyNakedTriple },
  { name: 'hiddenTriple', apply: applyHiddenTriple },
  { name: 'xWing', apply: applyXWing },
  { name: 'xyWing', apply: applyXYWing },
  { name: 'simpleColoring', apply: applySimpleColoring },
];

function tierToDifficulty(tier: 0 | 1 | 2 | 3 | 4): Difficulty | null {
  switch (tier) {
    case 1:
      return 'easy';
    case 2:
      return 'medium';
    case 3:
      return 'hard';
    case 4:
      return 'expert';
    default:
      return null;
  }
}

export interface HumanSolveOutput {
  board: Grid;
  cands: number[];
  grade: GradeResult;
}

export function solveWithHumanLogic(puzzle: readonly number[]): HumanSolveOutput {
  const counts = createEmptyCounts();
  const givens = puzzle.reduce((acc, v) => (v >= 1 && v <= 9 ? acc + 1 : acc), 0);

  const ctx = initContext(puzzle);
  if (!ctx) {
    return {
      board: puzzle.slice(),
      cands: new Array<number>(81).fill(0),
      grade: {
        solvable: false,
        difficulty: null,
        maxTechnique: null,
        maxTier: 0,
        score: 0,
        techniqueCounts: counts,
        givens,
      },
    };
  }

  let maxTier: 0 | 1 | 2 | 3 | 4 = 0;
  let maxTechnique: TechniqueName | null = null;
  let score = 0;

  while (ctx.remaining > 0) {
    let progressed = false;

    for (const step of TECHNIQUE_STEPS) {
      if (step.apply(ctx)) {
        if (hasContradiction(ctx)) {
          return {
            board: Array.from(ctx.board),
            cands: Array.from(ctx.cands),
            grade: {
              solvable: false,
              difficulty: null,
              maxTechnique,
              maxTier,
              score,
              techniqueCounts: counts,
              givens,
            },
          };
        }

        counts[step.name]++;
        const meta = TECHNIQUE_WEIGHTS[step.name];
        score += meta.weight;
        if (meta.tier > maxTier) {
          maxTier = meta.tier;
          maxTechnique = step.name;
        } else if (meta.tier === maxTier && maxTechnique !== null) {
          if (meta.weight > TECHNIQUE_WEIGHTS[maxTechnique].weight) {
            maxTechnique = step.name;
          }
        } else if (maxTechnique === null) {
          maxTechnique = step.name;
        }

        progressed = true;
        break;
      }
    }

    if (!progressed) {
      break;
    }
  }

  const finalBoard = Array.from(ctx.board);
  const solvable = ctx.remaining === 0 && isValidGrid(finalBoard);
  const difficulty = solvable ? tierToDifficulty(maxTier) : null;

  return {
    board: finalBoard,
    cands: Array.from(ctx.cands),
    grade: {
      solvable,
      difficulty,
      maxTechnique,
      maxTier,
      score,
      techniqueCounts: counts,
      givens,
    },
  };
}

export function gradePuzzle(puzzle: readonly number[]): GradeResult {
  return solveWithHumanLogic(puzzle).grade;
}
