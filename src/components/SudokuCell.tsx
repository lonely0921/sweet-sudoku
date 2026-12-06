import { memo } from 'react';
import { CELL_COL, CELL_ROW, DIGIT_BIT } from '../engine/constants.ts';

export interface SudokuCellProps {
  index: number;
  value: number;
  isGiven: boolean;
  notesMask: number;
  isSelected: boolean;
  isPeer: boolean;
  isSameDigit: boolean;
  highlightedNoteDigit: number | null;
  isConflict: boolean;
  isCheckedError: boolean;
  isPaused: boolean;
  isUnitCompletedAnim: boolean;
  onSelect: (index: number) => void;
}

const NOTE_DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export const SudokuCell = memo(function SudokuCell({
  index,
  value,
  isGiven,
  notesMask,
  isSelected,
  isPeer,
  isSameDigit,
  highlightedNoteDigit,
  isConflict,
  isCheckedError,
  isPaused,
  isUnitCompletedAnim,
  onSelect,
}: SudokuCellProps) {
  const row = CELL_ROW[index] ?? 0;
  const col = CELL_COL[index] ?? 0;

  const classes = ['sudoku-cell'];
  if (col === 2 || col === 5) classes.push('box-right');
  if (row === 2 || row === 5) classes.push('box-bottom');
  if (col === 8) classes.push('col-end');
  if (row === 8) classes.push('row-end');
  if (isPeer) classes.push('is-peer');
  if (
    !isPaused &&
    value === 0 &&
    highlightedNoteDigit !== null &&
    (notesMask & (DIGIT_BIT[highlightedNoteDigit] ?? 0)) !== 0
  ) {
    classes.push('is-note-match');
  }
  if (isSameDigit) classes.push('is-same-digit');
  if (isConflict) classes.push('is-conflict');
  if (isCheckedError) classes.push('is-checked-error');
  if (isSelected) classes.push('is-selected');
  if (isUnitCompletedAnim) classes.push('anim-unit-complete');

  const ariaLabel = isPaused
    ? `第 ${row + 1} 列第 ${col + 1} 欄，遊戲已暫停`
    : value !== 0
      ? `第 ${row + 1} 列第 ${col + 1} 欄，${isGiven ? '題目' : '已填'} ${value}`
      : `第 ${row + 1} 列第 ${col + 1} 欄，空白`;

  return (
    <button
      type="button"
      role="gridcell"
      aria-label={ariaLabel}
      aria-selected={isSelected}
      data-cell-index={index}
      data-given={isGiven ? 'true' : 'false'}
      data-conflict={isConflict ? 'true' : 'false'}
      data-checked-error={isCheckedError ? 'true' : 'false'}
      className={classes.join(' ')}
      onClick={() => onSelect(index)}
    >
      {isPaused ? null : value !== 0 ? (
        <span
          key={`${index}-${value}`}
          className={`cell-digit ${isGiven ? 'is-given' : 'is-user anim-cell-pop'}`}
        >
          {value}
        </span>
      ) : notesMask !== 0 ? (
        <span className="notes-grid" aria-hidden="true">
          {NOTE_DIGITS.map((d) => {
            const active = (notesMask & (DIGIT_BIT[d] ?? 0)) !== 0;
            const highlighted = active && highlightedNoteDigit === d;
            return (
              <span
                key={d}
                className={`note-item ${active ? 'is-active' : ''} ${highlighted ? 'is-highlighted' : ''}`}
              >
                {active ? d : ''}
              </span>
            );
          })}
        </span>
      ) : null}
    </button>
  );
});
