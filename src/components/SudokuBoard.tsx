import { useMemo } from 'react';
import { DIFFICULTY_META, getDessertById } from '../data/desserts.ts';
import { CELL_BOX, CELL_COL, CELL_ROW } from '../engine/constants.ts';
import { getBoardDerivedState, useGameStore } from '../store/gameStore.ts';
import { useSettingsStore } from '../store/settingsStore.ts';
import { formatTime } from '../utils/formatTime.ts';
import { SudokuCell } from './SudokuCell.tsx';

export interface SudokuBoardProps {
  onGoHome: () => void;
}

export function SudokuBoard({ onGoHome }: SudokuBoardProps) {
  const activeGame = useGameStore((s) => s.activeGame);
  const selectedCell = useGameStore((s) => s.selectedCell);
  const lockedDigit = useGameStore((s) => s.lockedDigit);
  const checkedErrorCells = useGameStore((s) => s.checkedErrorCells);
  const newlyCompletedUnits = useGameStore((s) => s.newlyCompletedUnits);
  const selectCell = useGameStore((s) => s.selectCell);
  const resumeGame = useGameStore((s) => s.resumeGame);
  const restartCurrentGame = useGameStore((s) => s.restartCurrentGame);
  const startFreeGame = useGameStore((s) => s.startFreeGame);
  const highlightSameNumber = useSettingsStore((s) => s.highlightSameNumber);

  const derived = useMemo(
    () => (activeGame ? getBoardDerivedState(activeGame.grid) : null),
    [activeGame],
  );

  const checkedSet = useMemo(() => new Set(checkedErrorCells), [checkedErrorCells]);
  const newRows = useMemo(() => new Set(newlyCompletedUnits.rows), [newlyCompletedUnits.rows]);
  const newCols = useMemo(() => new Set(newlyCompletedUnits.cols), [newlyCompletedUnits.cols]);
  const newBoxes = useMemo(() => new Set(newlyCompletedUnits.boxes), [newlyCompletedUnits.boxes]);

  if (!activeGame || !derived) return null;

  const isPaused = activeGame.status === 'paused';
  const isWon = activeGame.status === 'won';

  const selectedRow = selectedCell !== null ? (CELL_ROW[selectedCell] ?? -1) : -1;
  const selectedCol = selectedCell !== null ? (CELL_COL[selectedCell] ?? -1) : -1;
  const selectedBox = selectedCell !== null ? (CELL_BOX[selectedCell] ?? -1) : -1;
  const selectedVal = selectedCell !== null ? (activeGame.grid[selectedCell] ?? 0) : 0;

  const activeHighlightDigit =
    highlightSameNumber && !isPaused
      ? lockedDigit !== null
        ? lockedDigit
        : selectedVal !== 0
          ? selectedVal
          : null
      : null;

  const rewardDessert = activeGame.lastReward
    ? getDessertById(activeGame.lastReward.dessertId)
    : undefined;
  const diffMeta = DIFFICULTY_META[activeGame.difficulty];

  return (
    <div className="board-wrapper">
      <div className="sudoku-grid" role="grid" aria-label="9×9 數獨棋盤">
        {activeGame.grid.map((val, idx) => {
          const r = CELL_ROW[idx] ?? 0;
          const c = CELL_COL[idx] ?? 0;
          const b = CELL_BOX[idx] ?? 0;
          const isGiven = (activeGame.givens[idx] ?? 0) !== 0;
          const isSelected = selectedCell === idx && !isPaused;
          const isPeer =
            !isPaused &&
            selectedCell !== null &&
            idx !== selectedCell &&
            (r === selectedRow || c === selectedCol || b === selectedBox);
          const isSameDigit =
            !isPaused &&
            activeHighlightDigit !== null &&
            val === activeHighlightDigit &&
            idx !== selectedCell;
          const isConflict = !isPaused && derived.report.conflictCells.has(idx);
          const isCheckedError = !isPaused && checkedSet.has(idx);
          const isUnitCompletedAnim =
            !isPaused && (newRows.has(r) || newCols.has(c) || newBoxes.has(b));

          return (
            <SudokuCell
              key={idx}
              index={idx}
              value={val}
              isGiven={isGiven}
              notesMask={activeGame.notes[idx] ?? 0}
              isSelected={isSelected}
              isPeer={isPeer}
              isSameDigit={isSameDigit}
              highlightedNoteDigit={activeHighlightDigit}
              isConflict={isConflict}
              isCheckedError={isCheckedError}
              isPaused={isPaused}
              isUnitCompletedAnim={isUnitCompletedAnim}
              onSelect={selectCell}
            />
          );
        })}
      </div>

      {isPaused && (
        <div className="board-overlay anim-modal-in" role="dialog" aria-label="遊戲暫停">
          <span className="overlay-badge">休息一下 ☕</span>
          <h2 className="overlay-title">遊戲已暫停</h2>
          <p className="overlay-desc">為了維持純粹推理，暫停時已為你隱藏棋盤數字。</p>
          <div className="overlay-actions">
            <button type="button" className="btn-primary" onClick={resumeGame}>
              繼續遊玩
            </button>
            <button type="button" className="btn-secondary" onClick={restartCurrentGame}>
              重新開始本局
            </button>
          </div>
        </div>
      )}

      {isWon && (
        <div className="board-overlay anim-modal-in" role="dialog" aria-label="恭喜過關">
          <span className="overlay-badge">
            {activeGame.lastReward?.isNewUnlock ? '解鎖新甜點 ✨' : '再次品嚐 🍰'}
          </span>
          <h2 className="overlay-title">
            {rewardDessert ? rewardDessert.name : `${diffMeta.dessertName}完成！`}
          </h2>
          <p className="overlay-desc">
            {diffMeta.label}難度・用時 {formatTime(activeGame.elapsedSeconds)}
            {rewardDessert ? ` — ${rewardDessert.quote}` : ''}
          </p>
          <div className="overlay-actions">
            {activeGame.mode === 'free' && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  void startFreeGame(activeGame.difficulty);
                }}
              >
                再玩一局
              </button>
            )}
            <button type="button" className="btn-secondary" onClick={onGoHome}>
              回到首頁
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
