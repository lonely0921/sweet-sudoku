import { create } from 'zustand';
import {
  DIGIT_BIT,
  PEERS,
  analyzeBoard,
  checkErrorsAgainstSolution,
  computeNakedSingleAutoFinish,
  getCompletedUnits,
  getRemainingCount,
  isBoardSolved,
  isDigitCompleted,
  puzzlePool,
} from '../engine/index.ts';
import type {
  CompletedUnits,
  ConflictReport,
  Difficulty,
  GeneratedPuzzle,
} from '../engine/types.ts';
import { type UnlockReward, useMetaStore } from './metaStore.ts';
import { STORAGE_KEYS, readStorage, removeStorage, writeStorage } from './storage.ts';

export type GameMode = 'free' | 'daily';
export type GameStatus = 'playing' | 'paused' | 'won';

export interface CellChange {
  index: number;
  prevValue: number;
  nextValue: number;
  prevNotes: number;
  nextNotes: number;
}

export interface HistoryEntry {
  changes: CellChange[];
}

export interface CheckBanner {
  type: 'clean' | 'errors';
  errorCount: number;
}

export interface ActiveGameSnapshot {
  id: string;
  mode: GameMode;
  dateKey?: string;
  difficulty: Difficulty;
  givens: number[];
  solution: number[];
  grid: number[];
  notes: number[];
  elapsedSeconds: number;
  usedCheckErrors: boolean;
  checkErrorsCount: number;
  status: GameStatus;
  history: HistoryEntry[];
  historyIndex: number;
  lastReward: UnlockReward | null;
}

export interface SavedFreeSummary {
  difficulty: Difficulty;
  elapsedSeconds: number;
  status: GameStatus;
}

export interface SavedDailySummary {
  dateKey: string;
  difficulty: Difficulty;
  elapsedSeconds: number;
  status: GameStatus;
}

export interface BoardDerivedState {
  report: ConflictReport;
  remainingByDigit: number[];
  completedDigits: boolean[];
  completedUnits: CompletedUnits;
}

const EMPTY_UNITS: CompletedUnits = { rows: [], cols: [], boxes: [] };

export function getBoardDerivedState(grid: readonly number[]): BoardDerivedState {
  const report = analyzeBoard(grid);
  const remainingByDigit = new Array<number>(10).fill(0);
  const completedDigits = new Array<boolean>(10).fill(false);

  for (let d = 1; d <= 9; d++) {
    remainingByDigit[d] = getRemainingCount(report, d);
    completedDigits[d] = isDigitCompleted(report, d);
  }

  return {
    report,
    remainingByDigit,
    completedDigits,
    completedUnits: getCompletedUnits(grid),
  };
}

function diffCompletedUnits(prev: CompletedUnits, next: CompletedUnits): CompletedUnits {
  const prevRows = new Set(prev.rows);
  const prevCols = new Set(prev.cols);
  const prevBoxes = new Set(prev.boxes);
  return {
    rows: next.rows.filter((r) => !prevRows.has(r)),
    cols: next.cols.filter((c) => !prevCols.has(c)),
    boxes: next.boxes.filter((b) => !prevBoxes.has(b)),
  };
}

function isNumberArray81(val: unknown): val is number[] {
  return (
    Array.isArray(val) &&
    val.length === 81 &&
    val.every((n) => typeof n === 'number' && Number.isFinite(n))
  );
}

function isValidSnapshot(val: unknown): val is ActiveGameSnapshot {
  if (typeof val !== 'object' || val === null) return false;
  const s = val as Partial<ActiveGameSnapshot>;
  return (
    typeof s.id === 'string' &&
    (s.mode === 'free' || s.mode === 'daily') &&
    (s.difficulty === 'easy' ||
      s.difficulty === 'medium' ||
      s.difficulty === 'hard' ||
      s.difficulty === 'expert') &&
    isNumberArray81(s.givens) &&
    isNumberArray81(s.solution) &&
    isNumberArray81(s.grid) &&
    isNumberArray81(s.notes) &&
    typeof s.elapsedSeconds === 'number' &&
    typeof s.usedCheckErrors === 'boolean' &&
    typeof s.checkErrorsCount === 'number' &&
    (s.status === 'playing' || s.status === 'paused' || s.status === 'won') &&
    Array.isArray(s.history) &&
    typeof s.historyIndex === 'number'
  );
}

function slotKey(mode: GameMode): string {
  return mode === 'daily' ? STORAGE_KEYS.ACTIVE_DAILY : STORAGE_KEYS.ACTIVE_FREE;
}

function readSavedSnapshot(mode: GameMode): ActiveGameSnapshot | null {
  const key = slotKey(mode);
  const candidate = readStorage<ActiveGameSnapshot | null>(
    key,
    null,
    (v): v is ActiveGameSnapshot | null => v === null || isValidSnapshot(v),
  );
  return candidate;
}

function toFreeSummary(snapshot: ActiveGameSnapshot | null): SavedFreeSummary | null {
  if (!snapshot || snapshot.mode !== 'free') return null;
  return {
    difficulty: snapshot.difficulty,
    elapsedSeconds: snapshot.elapsedSeconds,
    status: snapshot.status,
  };
}

function toDailySummary(snapshot: ActiveGameSnapshot | null): SavedDailySummary | null {
  if (!snapshot || snapshot.mode !== 'daily' || !snapshot.dateKey) return null;
  return {
    dateKey: snapshot.dateKey,
    difficulty: snapshot.difficulty,
    elapsedSeconds: snapshot.elapsedSeconds,
    status: snapshot.status,
  };
}

function createSnapshotFromPuzzle(
  generated: GeneratedPuzzle,
  mode: GameMode,
  dateKey?: string,
): ActiveGameSnapshot {
  const snapshot: ActiveGameSnapshot = {
    id: generated.id,
    mode,
    difficulty: generated.difficulty,
    givens: generated.puzzle.slice(),
    solution: generated.solution.slice(),
    grid: generated.puzzle.slice(),
    notes: new Array<number>(81).fill(0),
    elapsedSeconds: 0,
    usedCheckErrors: false,
    checkErrorsCount: 0,
    status: 'playing',
    history: [],
    historyIndex: -1,
    lastReward: null,
  };
  if (dateKey !== undefined) {
    snapshot.dateKey = dateKey;
  }
  return snapshot;
}

export interface GameState {
  activeGame: ActiveGameSnapshot | null;
  selectedCell: number | null;
  notesMode: boolean;
  lockedDigit: number | null;
  checkedErrorCells: number[];
  checkBanner: CheckBanner | null;
  lastCompletedUnits: CompletedUnits;
  newlyCompletedUnits: CompletedUnits;
  isLoading: boolean;
  savedFreeSummary: SavedFreeSummary | null;
  savedDailySummary: SavedDailySummary | null;

  startFreeGame: (difficulty: Difficulty, prebuilt?: GeneratedPuzzle) => Promise<void>;
  startDailyGame: (dateKey: string, prebuilt?: GeneratedPuzzle) => Promise<void>;
  startSharedPuzzle: (generated: GeneratedPuzzle) => void;
  resumeSavedGame: (mode: GameMode) => boolean;
  selectCell: (index: number | null) => void;
  toggleLockedDigit: (digit: number | null) => void;
  setLockedDigit: (digit: number | null) => void;
  toggleNotesMode: () => void;
  setNotesMode: (enabled: boolean) => void;
  inputDigit: (digit: number) => void;
  autoFinish: () => boolean;
  eraseSelected: () => void;
  undo: () => void;
  redo: () => void;
  checkErrors: () => void;
  clearCheckFeedback: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  tickSecond: () => void;
  restartCurrentGame: () => void;
  hydrateFromStorage: () => void;
  resetStoreForTest: () => void;
}

function loadInitialSummaries(): {
  savedFreeSummary: SavedFreeSummary | null;
  savedDailySummary: SavedDailySummary | null;
} {
  return {
    savedFreeSummary: toFreeSummary(readSavedSnapshot('free')),
    savedDailySummary: toDailySummary(readSavedSnapshot('daily')),
  };
}

export const useGameStore = create<GameState>((set, get) => {
  const persistSnapshot = (snapshot: ActiveGameSnapshot): void => {
    writeStorage(slotKey(snapshot.mode), snapshot);
    if (snapshot.mode === 'free') {
      set({ savedFreeSummary: toFreeSummary(snapshot) });
    } else {
      set({ savedDailySummary: toDailySummary(snapshot) });
    }
  };

  const applyDigitToCell = (idx: number, digit: number): void => {
    const state = get();
    const game = state.activeGame;
    if (!game || game.status !== 'playing') return;
    if (idx < 0 || idx >= 81 || digit < 1 || digit > 9) return;
    if ((game.givens[idx] ?? 0) !== 0) return;

    const bit = DIGIT_BIT[digit] ?? 0;

    if (state.notesMode) {
      if ((game.grid[idx] ?? 0) !== 0) return;
      const prevNotes = game.notes[idx] ?? 0;
      const nextNotesVal = prevNotes ^ bit;
      if (prevNotes === nextNotesVal) return;

      const nextNotes = game.notes.slice();
      nextNotes[idx] = nextNotesVal;

      const entry: HistoryEntry = {
        changes: [
          {
            index: idx,
            prevValue: 0,
            nextValue: 0,
            prevNotes,
            nextNotes: nextNotesVal,
          },
        ],
      };

      const nextHistory = game.history.slice(0, game.historyIndex + 1);
      nextHistory.push(entry);

      const updated: ActiveGameSnapshot = {
        ...game,
        notes: nextNotes,
        history: nextHistory,
        historyIndex: nextHistory.length - 1,
      };

      set({
        activeGame: updated,
        checkBanner: null,
        newlyCompletedUnits: EMPTY_UNITS,
      });
      persistSnapshot(updated);
      return;
    }

    // Fill mode
    const prevValue = game.grid[idx] ?? 0;
    const prevNotes = game.notes[idx] ?? 0;
    if (prevValue === digit && prevNotes === 0) return;

    const nextGrid = game.grid.slice();
    const nextNotes = game.notes.slice();
    nextGrid[idx] = digit;
    nextNotes[idx] = 0;

    const changes: CellChange[] = [
      {
        index: idx,
        prevValue,
        nextValue: digit,
        prevNotes,
        nextNotes: 0,
      },
    ];

    // Auto-clear conflicting pencil marks across same row, column, and box
    for (const peer of PEERS[idx] ?? []) {
      const peerPrevNotes = nextNotes[peer] ?? 0;
      if ((peerPrevNotes & bit) !== 0) {
        const peerNextNotes = peerPrevNotes & ~bit;
        nextNotes[peer] = peerNextNotes;
        changes.push({
          index: peer,
          prevValue: nextGrid[peer] ?? 0,
          nextValue: nextGrid[peer] ?? 0,
          prevNotes: peerPrevNotes,
          nextNotes: peerNextNotes,
        });
      }
    }

    const nextHistory = game.history.slice(0, game.historyIndex + 1);
    nextHistory.push({ changes });

    const nextCompletedUnits = getCompletedUnits(nextGrid);
    const newlyCompleted = diffCompletedUnits(state.lastCompletedUnits, nextCompletedUnits);
    const nextCheckedErrors = state.checkedErrorCells.filter((cell) => cell !== idx);

    let nextStatus: GameStatus = game.status;
    let nextReward = game.lastReward;
    let nextLockedDigit = state.lockedDigit;

    if (isBoardSolved(nextGrid)) {
      nextStatus = 'won';
      nextLockedDigit = null;
      nextReward = useMetaStore.getState().recordGameCompleted({
        mode: game.mode,
        difficulty: game.difficulty,
        timeSeconds: game.elapsedSeconds,
        usedCheckErrors: game.usedCheckErrors,
        dateKey: game.dateKey,
      });
    }

    const updated: ActiveGameSnapshot = {
      ...game,
      grid: nextGrid,
      notes: nextNotes,
      history: nextHistory,
      historyIndex: nextHistory.length - 1,
      status: nextStatus,
      lastReward: nextReward,
    };

    set({
      activeGame: updated,
      lockedDigit: nextLockedDigit,
      checkedErrorCells: nextCheckedErrors,
      checkBanner: null,
      lastCompletedUnits: nextCompletedUnits,
      newlyCompletedUnits: newlyCompleted,
    });
    persistSnapshot(updated);
  };

  return {
    activeGame: null,
    selectedCell: null,
    notesMode: false,
    lockedDigit: null,
    checkedErrorCells: [],
    checkBanner: null,
    lastCompletedUnits: EMPTY_UNITS,
    newlyCompletedUnits: EMPTY_UNITS,
    isLoading: false,
    ...loadInitialSummaries(),

    startFreeGame: async (difficulty, prebuilt) => {
      set({ isLoading: true });
      try {
        const generated = prebuilt ?? (await puzzlePool.takePuzzle(difficulty));
        const snapshot = createSnapshotFromPuzzle(generated, 'free');
        useMetaStore.getState().recordGameStarted(difficulty);

        set({
          activeGame: snapshot,
          selectedCell: null,
          notesMode: false,
          lockedDigit: null,
          checkedErrorCells: [],
          checkBanner: null,
          lastCompletedUnits: getCompletedUnits(snapshot.grid),
          newlyCompletedUnits: EMPTY_UNITS,
          isLoading: false,
        });
        persistSnapshot(snapshot);
      } catch (err) {
        set({ isLoading: false });
        throw err;
      }
    },

    startDailyGame: async (dateKey, prebuilt) => {
      if (!prebuilt) {
        const existing = readSavedSnapshot('daily');
        if (existing && existing.dateKey === dateKey && existing.status !== 'won') {
          const resumed: ActiveGameSnapshot =
            existing.status === 'paused' ? { ...existing, status: 'playing' } : existing;
          set({
            activeGame: resumed,
            selectedCell: null,
            notesMode: false,
            lockedDigit: null,
            checkedErrorCells: [],
            checkBanner: null,
            lastCompletedUnits: getCompletedUnits(resumed.grid),
            newlyCompletedUnits: EMPTY_UNITS,
          });
          persistSnapshot(resumed);
          return;
        }
      }

      set({ isLoading: true });
      try {
        const generated = prebuilt ?? (await puzzlePool.getDailyPuzzle(dateKey));
        const snapshot = createSnapshotFromPuzzle(generated, 'daily', dateKey);
        useMetaStore.getState().recordGameStarted(generated.difficulty);

        set({
          activeGame: snapshot,
          selectedCell: null,
          notesMode: false,
          lockedDigit: null,
          checkedErrorCells: [],
          checkBanner: null,
          lastCompletedUnits: getCompletedUnits(snapshot.grid),
          newlyCompletedUnits: EMPTY_UNITS,
          isLoading: false,
        });
        persistSnapshot(snapshot);
      } catch (err) {
        set({ isLoading: false });
        throw err;
      }
    },

    startSharedPuzzle: (generated) => {
      const snapshot = createSnapshotFromPuzzle(generated, 'free');
      useMetaStore.getState().recordGameStarted(generated.difficulty);

      set({
        activeGame: snapshot,
        selectedCell: null,
        notesMode: false,
        lockedDigit: null,
        checkedErrorCells: [],
        checkBanner: null,
        lastCompletedUnits: getCompletedUnits(snapshot.grid),
        newlyCompletedUnits: EMPTY_UNITS,
        isLoading: false,
      });
      persistSnapshot(snapshot);
    },

    resumeSavedGame: (mode) => {
      const saved = readSavedSnapshot(mode);
      if (!saved) return false;

      const resumed: ActiveGameSnapshot =
        saved.status === 'paused' ? { ...saved, status: 'playing' } : saved;

      set({
        activeGame: resumed,
        selectedCell: null,
        notesMode: false,
        lockedDigit: null,
        checkedErrorCells: [],
        checkBanner: null,
        lastCompletedUnits: getCompletedUnits(resumed.grid),
        newlyCompletedUnits: EMPTY_UNITS,
      });
      persistSnapshot(resumed);
      return true;
    },

    selectCell: (index) => {
      const state = get();
      set({ selectedCell: index });
      if (
        index !== null &&
        state.lockedDigit !== null &&
        state.activeGame?.status === 'playing' &&
        (state.activeGame.givens[index] ?? 0) === 0
      ) {
        applyDigitToCell(index, state.lockedDigit);
      }
    },

    toggleLockedDigit: (digit) => {
      if (digit === null) {
        set({ lockedDigit: null });
        return;
      }
      set((s) => ({
        lockedDigit: s.lockedDigit === digit ? null : digit,
      }));
    },

    setLockedDigit: (digit) => {
      set({ lockedDigit: digit });
    },

    toggleNotesMode: () => {
      set((s) => ({ notesMode: !s.notesMode }));
    },

    setNotesMode: (enabled) => {
      set({ notesMode: enabled });
    },

    inputDigit: (digit) => {
      const idx = get().selectedCell;
      if (idx === null) return;
      applyDigitToCell(idx, digit);
    },

    autoFinish: () => {
      const state = get();
      const game = state.activeGame;
      if (!game || game.status !== 'playing') return false;

      const solvedGrid = computeNakedSingleAutoFinish(game.grid);
      if (!solvedGrid) return false;

      const changes: CellChange[] = [];
      const nextNotes = game.notes.slice();

      for (let i = 0; i < 81; i++) {
        const prevVal = game.grid[i] ?? 0;
        const nextVal = solvedGrid[i] ?? 0;
        const prevNote = game.notes[i] ?? 0;
        if (prevVal !== nextVal || (prevVal === 0 && prevNote !== 0)) {
          nextNotes[i] = 0;
          changes.push({
            index: i,
            prevValue: prevVal,
            nextValue: nextVal,
            prevNotes: prevNote,
            nextNotes: 0,
          });
        }
      }

      if (changes.length === 0) return false;

      const nextHistory = game.history.slice(0, game.historyIndex + 1);
      nextHistory.push({ changes });

      const nextCompletedUnits = getCompletedUnits(solvedGrid);
      const newlyCompleted = diffCompletedUnits(state.lastCompletedUnits, nextCompletedUnits);
      const reward = useMetaStore.getState().recordGameCompleted({
        mode: game.mode,
        difficulty: game.difficulty,
        timeSeconds: game.elapsedSeconds,
        usedCheckErrors: game.usedCheckErrors,
        dateKey: game.dateKey,
      });

      const updated: ActiveGameSnapshot = {
        ...game,
        grid: solvedGrid,
        notes: nextNotes,
        history: nextHistory,
        historyIndex: nextHistory.length - 1,
        status: 'won',
        lastReward: reward,
      };

      set({
        activeGame: updated,
        lockedDigit: null,
        checkedErrorCells: [],
        checkBanner: null,
        lastCompletedUnits: nextCompletedUnits,
        newlyCompletedUnits: newlyCompleted,
      });
      persistSnapshot(updated);
      return true;
    },

    eraseSelected: () => {
      const state = get();
      const game = state.activeGame;
      const idx = state.selectedCell;
      if (!game || game.status !== 'playing' || idx === null) return;
      if ((game.givens[idx] ?? 0) !== 0) return;

      const prevValue = game.grid[idx] ?? 0;
      const prevNotes = game.notes[idx] ?? 0;
      const nextCheckedErrors = state.checkedErrorCells.filter((c) => c !== idx);

      if (prevValue === 0 && prevNotes === 0) {
        if (nextCheckedErrors.length !== state.checkedErrorCells.length) {
          set({ checkedErrorCells: nextCheckedErrors, checkBanner: null });
        }
        return;
      }

      const nextGrid = game.grid.slice();
      const nextNotes = game.notes.slice();
      nextGrid[idx] = 0;
      nextNotes[idx] = 0;

      const nextHistory = game.history.slice(0, game.historyIndex + 1);
      nextHistory.push({
        changes: [
          {
            index: idx,
            prevValue,
            nextValue: 0,
            prevNotes,
            nextNotes: 0,
          },
        ],
      });

      const updated: ActiveGameSnapshot = {
        ...game,
        grid: nextGrid,
        notes: nextNotes,
        history: nextHistory,
        historyIndex: nextHistory.length - 1,
      };

      set({
        activeGame: updated,
        checkedErrorCells: nextCheckedErrors,
        checkBanner: null,
        lastCompletedUnits: getCompletedUnits(nextGrid),
        newlyCompletedUnits: EMPTY_UNITS,
      });
      persistSnapshot(updated);
    },

    undo: () => {
      const state = get();
      const game = state.activeGame;
      if (!game || game.status !== 'playing' || game.historyIndex < 0) return;

      const entry = game.history[game.historyIndex];
      if (!entry) return;

      const nextGrid = game.grid.slice();
      const nextNotes = game.notes.slice();

      for (const change of entry.changes) {
        nextGrid[change.index] = change.prevValue;
        nextNotes[change.index] = change.prevNotes;
      }

      const updated: ActiveGameSnapshot = {
        ...game,
        grid: nextGrid,
        notes: nextNotes,
        historyIndex: game.historyIndex - 1,
      };

      set({
        activeGame: updated,
        checkedErrorCells: [],
        checkBanner: null,
        lastCompletedUnits: getCompletedUnits(nextGrid),
        newlyCompletedUnits: EMPTY_UNITS,
      });
      persistSnapshot(updated);
    },

    redo: () => {
      const state = get();
      const game = state.activeGame;
      if (!game || game.status !== 'playing') return;
      const nextIdx = game.historyIndex + 1;
      const entry = game.history[nextIdx];
      if (!entry) return;

      const nextGrid = game.grid.slice();
      const nextNotes = game.notes.slice();

      for (const change of entry.changes) {
        nextGrid[change.index] = change.nextValue;
        nextNotes[change.index] = change.nextNotes;
      }

      const updated: ActiveGameSnapshot = {
        ...game,
        grid: nextGrid,
        notes: nextNotes,
        historyIndex: nextIdx,
      };

      set({
        activeGame: updated,
        checkedErrorCells: [],
        checkBanner: null,
        lastCompletedUnits: getCompletedUnits(nextGrid),
        newlyCompletedUnits: EMPTY_UNITS,
      });
      persistSnapshot(updated);
    },

    checkErrors: () => {
      const game = get().activeGame;
      if (!game || game.status === 'won') return;

      const errors = checkErrorsAgainstSolution(game.grid, game.givens, game.solution);
      const banner: CheckBanner =
        errors.length === 0
          ? { type: 'clean', errorCount: 0 }
          : { type: 'errors', errorCount: errors.length };

      const updated: ActiveGameSnapshot = {
        ...game,
        usedCheckErrors: true,
        checkErrorsCount: game.checkErrorsCount + 1,
      };

      set({
        activeGame: updated,
        checkedErrorCells: errors,
        checkBanner: banner,
      });
      persistSnapshot(updated);
    },

    clearCheckFeedback: () => {
      set({ checkedErrorCells: [], checkBanner: null });
    },

    pauseGame: () => {
      const game = get().activeGame;
      if (!game || game.status !== 'playing') return;
      const updated: ActiveGameSnapshot = {
        ...game,
        status: 'paused',
      };
      set({ activeGame: updated, lockedDigit: null });
      persistSnapshot(updated);
    },

    resumeGame: () => {
      const game = get().activeGame;
      if (!game || game.status !== 'paused') return;
      const updated: ActiveGameSnapshot = {
        ...game,
        status: 'playing',
      };
      set({ activeGame: updated });
      persistSnapshot(updated);
    },

    tickSecond: () => {
      const game = get().activeGame;
      if (!game || game.status !== 'playing') return;
      const updated: ActiveGameSnapshot = {
        ...game,
        elapsedSeconds: game.elapsedSeconds + 1,
      };
      set({ activeGame: updated });
      persistSnapshot(updated);
    },

    restartCurrentGame: () => {
      const game = get().activeGame;
      if (!game) return;
      const reset: ActiveGameSnapshot = {
        ...game,
        grid: game.givens.slice(),
        notes: new Array<number>(81).fill(0),
        elapsedSeconds: 0,
        usedCheckErrors: false,
        checkErrorsCount: 0,
        status: 'playing',
        history: [],
        historyIndex: -1,
        lastReward: null,
      };
      set({
        activeGame: reset,
        selectedCell: null,
        notesMode: false,
        lockedDigit: null,
        checkedErrorCells: [],
        checkBanner: null,
        lastCompletedUnits: getCompletedUnits(reset.grid),
        newlyCompletedUnits: EMPTY_UNITS,
      });
      persistSnapshot(reset);
    },

    hydrateFromStorage: () => {
      const free = readSavedSnapshot('free');
      const daily = readSavedSnapshot('daily');
      set({
        savedFreeSummary: toFreeSummary(free),
        savedDailySummary: toDailySummary(daily),
      });
    },

    resetStoreForTest: () => {
      removeStorage(STORAGE_KEYS.ACTIVE_FREE);
      removeStorage(STORAGE_KEYS.ACTIVE_DAILY);
      set({
        activeGame: null,
        selectedCell: null,
        notesMode: false,
        lockedDigit: null,
        checkedErrorCells: [],
        checkBanner: null,
        lastCompletedUnits: EMPTY_UNITS,
        newlyCompletedUnits: EMPTY_UNITS,
        isLoading: false,
        savedFreeSummary: null,
        savedDailySummary: null,
      });
    },
  };
});
