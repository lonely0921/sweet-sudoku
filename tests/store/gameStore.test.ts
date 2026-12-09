import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DIGIT_BIT } from '../../src/engine/constants.ts';
import { generatePuzzle } from '../../src/engine/generator.ts';
import type { GeneratedPuzzle } from '../../src/engine/types.ts';
import {
  getBoardDerivedState,
  useGameStore,
} from '../../src/store/gameStore.ts';
import { useMetaStore } from '../../src/store/metaStore.ts';
import { type StorageLike, setStorageBackend } from '../../src/store/storage.ts';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function makeFixedPuzzle(): GeneratedPuzzle {
  return generatePuzzle('easy', { seed: 'store-test-easy' });
}

function makeSecondPuzzle(): GeneratedPuzzle {
  return generatePuzzle('medium', { seed: 'store-test-daily' });
}

describe('gameStore', () => {
  beforeEach(() => {
    setStorageBackend(createMemoryStorage());
    useMetaStore.getState().resetMeta();
    useGameStore.getState().resetStoreForTest();
  });

  afterEach(() => {
    setStorageBackend(null);
  });

  it('auto-clears peer pencil marks on digit fill and restores them atomically on Undo/Redo', async () => {
    const prebuilt = makeFixedPuzzle();
    await useGameStore.getState().startFreeGame('easy', prebuilt);

    // Find an empty target cell that has empty row, col, and box peers
    const givens = prebuilt.puzzle;
    let target = -1;
    let rowPeer = -1;
    let colPeer = -1;
    let boxPeer = -1;

    for (let i = 0; i < 81; i++) {
      if (givens[i] !== 0) continue;
      const r = Math.floor(i / 9);
      const c = i % 9;
      const br = Math.floor(r / 3) * 3;
      const bc = Math.floor(c / 3) * 3;

      const rp = Array.from({ length: 9 }, (_, cc) => r * 9 + cc).find(
        (p) => p !== i && Math.floor((p % 9) / 3) !== Math.floor(c / 3) && givens[p] === 0,
      );
      const cp = Array.from({ length: 9 }, (_, rr) => rr * 9 + c).find(
        (p) => p !== i && Math.floor(Math.floor(p / 9) / 3) !== Math.floor(r / 3) && givens[p] === 0,
      );
      const bpCells: number[] = [];
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          const p = (br + dr) * 9 + (bc + dc);
          if (Math.floor(p / 9) !== r && p % 9 !== c && givens[p] === 0) {
            bpCells.push(p);
          }
        }
      }

      if (rp !== undefined && cp !== undefined && bpCells[0] !== undefined) {
        target = i;
        rowPeer = rp;
        colPeer = cp;
        boxPeer = bpCells[0];
        break;
      }
    }

    expect(target).toBeGreaterThanOrEqual(0);
    const digit = prebuilt.solution[target]!;
    const bit = DIGIT_BIT[digit]!;

    // Add pencil marks for `digit` on row, col, and box peers
    useGameStore.getState().setNotesMode(true);
    for (const peer of [rowPeer, colPeer, boxPeer]) {
      useGameStore.getState().selectCell(peer);
      useGameStore.getState().inputDigit(digit);
      expect((useGameStore.getState().activeGame?.notes[peer] ?? 0) & bit).toBe(bit);
    }

    // Place `digit` on target in fill mode -> must auto-clear all 3 peer notes
    useGameStore.getState().setNotesMode(false);
    useGameStore.getState().selectCell(target);
    useGameStore.getState().inputDigit(digit);

    const afterFill = useGameStore.getState().activeGame!;
    expect(afterFill.grid[target]).toBe(digit);
    expect((afterFill.notes[rowPeer] ?? 0) & bit).toBe(0);
    expect((afterFill.notes[colPeer] ?? 0) & bit).toBe(0);
    expect((afterFill.notes[boxPeer] ?? 0) & bit).toBe(0);

    // Single Undo must revert target cell AND restore all 3 peer notes atomically
    useGameStore.getState().undo();
    const afterUndo = useGameStore.getState().activeGame!;
    expect(afterUndo.grid[target]).toBe(0);
    expect((afterUndo.notes[rowPeer] ?? 0) & bit).toBe(bit);
    expect((afterUndo.notes[colPeer] ?? 0) & bit).toBe(bit);
    expect((afterUndo.notes[boxPeer] ?? 0) & bit).toBe(bit);

    // Redo must re-apply target cell AND clear all 3 peer notes again
    useGameStore.getState().redo();
    const afterRedo = useGameStore.getState().activeGame!;
    expect(afterRedo.grid[target]).toBe(digit);
    expect((afterRedo.notes[rowPeer] ?? 0) & bit).toBe(0);
    expect((afterRedo.notes[colPeer] ?? 0) & bit).toBe(0);
    expect((afterRedo.notes[boxPeer] ?? 0) & bit).toBe(0);
  });

  it('supports locked-digit fast fill without modifying givens', async () => {
    const prebuilt = makeFixedPuzzle();
    await useGameStore.getState().startFreeGame('easy', prebuilt);

    const emptyCells: number[] = [];
    let givenCell = -1;
    for (let i = 0; i < 81; i++) {
      if (prebuilt.puzzle[i] === 0) emptyCells.push(i);
      else if (givenCell === -1) givenCell = i;
    }

    const c1 = emptyCells[0]!;
    const c2 = emptyCells[1]!;

    useGameStore.getState().toggleLockedDigit(7);
    expect(useGameStore.getState().lockedDigit).toBe(7);

    useGameStore.getState().selectCell(c1);
    useGameStore.getState().selectCell(c2);
    useGameStore.getState().selectCell(givenCell);

    const game = useGameStore.getState().activeGame!;
    expect(game.grid[c1]).toBe(7);
    expect(game.grid[c2]).toBe(7);
    expect(game.grid[givenCell]).toBe(prebuilt.puzzle[givenCell]);
  });

  it('isolates free play and daily challenge save slots cleanly', async () => {
    const freePuzzle = makeFixedPuzzle();
    const dailyPuzzle = makeSecondPuzzle();

    await useGameStore.getState().startFreeGame('easy', freePuzzle);
    const freeEmpty = freePuzzle.puzzle.findIndex((v) => v === 0);
    useGameStore.getState().selectCell(freeEmpty);
    useGameStore.getState().inputDigit(4);
    useGameStore.getState().tickSecond();
    useGameStore.getState().tickSecond();

    // Start Daily Challenge -> must NOT overwrite Free Play save slot
    await useGameStore.getState().startDailyGame('2026-12-06', dailyPuzzle);
    const dailyEmpty = dailyPuzzle.puzzle.findIndex((v) => v === 0);
    useGameStore.getState().selectCell(dailyEmpty);
    useGameStore.getState().inputDigit(9);

    expect(useGameStore.getState().activeGame?.mode).toBe('daily');
    expect(useGameStore.getState().savedFreeSummary).toMatchObject({
      difficulty: 'easy',
      elapsedSeconds: 2,
      status: 'playing',
    });

    // Resume Free Play -> exact board and elapsedSeconds preserved
    expect(useGameStore.getState().resumeSavedGame('free')).toBe(true);
    expect(useGameStore.getState().activeGame?.mode).toBe('free');
    expect(useGameStore.getState().activeGame?.grid[freeEmpty]).toBe(4);
    expect(useGameStore.getState().activeGame?.elapsedSeconds).toBe(2);

    // Resume Daily -> exact daily board preserved
    expect(useGameStore.getState().resumeSavedGame('daily')).toBe(true);
    expect(useGameStore.getState().activeGame?.mode).toBe('daily');
    expect(useGameStore.getState().activeGame?.grid[dailyEmpty]).toBe(9);
  });

  it('enforces non-spoiler live checks and supports on-demand checkErrors', async () => {
    const prebuilt = makeFixedPuzzle();
    await useGameStore.getState().startFreeGame('easy', prebuilt);

    const emptyIdx = prebuilt.puzzle.findIndex((v) => v === 0);
    const trueDigit = prebuilt.solution[emptyIdx]!;
    const wrongDigit = (trueDigit % 9) + 1;

    useGameStore.getState().selectCell(emptyIdx);
    useGameStore.getState().inputDigit(wrongDigit);

    // No error banner automatically shown; checkErrors has not been called
    expect(useGameStore.getState().checkBanner).toBeNull();
    expect(useGameStore.getState().checkedErrorCells).toEqual([]);
    expect(useGameStore.getState().activeGame?.usedCheckErrors).toBe(false);

    // Derived state reports counts strictly from placed digits
    const derived = getBoardDerivedState(useGameStore.getState().activeGame!.grid);
    expect(derived.remainingByDigit[wrongDigit]).toBeLessThan(9);

    // Explicit checkErrors flags the wrong cell without modifying the grid
    useGameStore.getState().checkErrors();
    expect(useGameStore.getState().checkedErrorCells).toEqual([emptyIdx]);
    expect(useGameStore.getState().checkBanner).toEqual({ type: 'errors', errorCount: 1 });
    expect(useGameStore.getState().activeGame?.grid[emptyIdx]).toBe(wrongDigit);
    expect(useGameStore.getState().activeGame?.usedCheckErrors).toBe(true);

    // Fixing the cell clears its error flag and subsequent check reports clean
    useGameStore.getState().inputDigit(trueDigit);
    expect(useGameStore.getState().checkedErrorCells).toEqual([]);
    useGameStore.getState().checkErrors();
    expect(useGameStore.getState().checkBanner).toEqual({ type: 'clean', errorCount: 0 });
  });

  it('handles timer pause/resume and completes game with dessert reward on victory', async () => {
    const prebuilt = makeFixedPuzzle();
    await useGameStore.getState().startFreeGame('easy', prebuilt);

    useGameStore.getState().tickSecond();
    useGameStore.getState().pauseGame();
    useGameStore.getState().tickSecond(); // ignored while paused
    expect(useGameStore.getState().activeGame?.elapsedSeconds).toBe(1);

    useGameStore.getState().resumeGame();
    useGameStore.getState().tickSecond();
    expect(useGameStore.getState().activeGame?.elapsedSeconds).toBe(2);

    // Fill all empty cells with the solution
    for (let i = 0; i < 81; i++) {
      if (prebuilt.puzzle[i] === 0) {
        useGameStore.getState().selectCell(i);
        useGameStore.getState().inputDigit(prebuilt.solution[i]!);
      }
    }

    const finished = useGameStore.getState().activeGame!;
    expect(finished.status).toBe('won');
    expect(finished.lastReward).not.toBeNull();
    expect(finished.lastReward?.isNewUnlock).toBe(true);
    expect(useMetaStore.getState().stats.easy.completed).toBe(1);
    expect(useMetaStore.getState().stats.easy.zeroCheckClears).toBe(1);

    // Timer does not increment after winning
    useGameStore.getState().tickSecond();
    expect(useGameStore.getState().activeGame?.elapsedSeconds).toBe(2);
  });

  it('supports pure-logic autoFinish and isolated startSharedPuzzle', async () => {
    const daily = makeSecondPuzzle();
    await useGameStore.getState().startDailyGame('2026-12-09', daily);
    const dailyEmpty = daily.puzzle.findIndex((v) => v === 0);
    useGameStore.getState().selectCell(dailyEmpty);
    useGameStore.getState().inputDigit(1);

    // Load a shared puzzle into free slot -> must NOT disturb daily save slot
    const shared = makeFixedPuzzle();
    useGameStore.getState().startSharedPuzzle(shared);
    expect(useGameStore.getState().activeGame?.mode).toBe('free');
    expect(useGameStore.getState().savedDailySummary?.dateKey).toBe('2026-12-09');

    // Fill all empty cells except last 3
    const empties: number[] = [];
    for (let i = 0; i < 81; i++) {
      if (shared.puzzle[i] === 0) empties.push(i);
    }
    for (let k = 0; k < empties.length - 3; k++) {
      const idx = empties[k]!;
      useGameStore.getState().selectCell(idx);
      useGameStore.getState().inputDigit(shared.solution[idx]!);
    }

    expect(useGameStore.getState().autoFinish()).toBe(true);
    expect(useGameStore.getState().activeGame?.status).toBe('won');
    expect(useGameStore.getState().activeGame?.grid).toEqual(shared.solution);
    expect(useGameStore.getState().activeGame?.lastReward).not.toBeNull();

    // Daily save slot remains untouched
    expect(useGameStore.getState().resumeSavedGame('daily')).toBe(true);
    expect(useGameStore.getState().activeGame?.grid[dailyEmpty]).toBe(1);
  });
});
