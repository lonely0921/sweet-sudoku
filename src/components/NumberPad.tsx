import { useMemo, useState } from 'react';
import { soundEngine } from '../audio/sound.ts';
import { getBoardDerivedState, useGameStore } from '../store/gameStore.ts';
import { useSettingsStore } from '../store/settingsStore.ts';

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export function NumberPad() {
  const activeGame = useGameStore((s) => s.activeGame);
  const selectedCell = useGameStore((s) => s.selectedCell);
  const lockedDigit = useGameStore((s) => s.lockedDigit);
  const notesMode = useGameStore((s) => s.notesMode);
  const inputDigit = useGameStore((s) => s.inputDigit);
  const setLockedDigit = useGameStore((s) => s.setLockedDigit);
  const toggleLockedDigit = useGameStore((s) => s.toggleLockedDigit);
  const showRemainingCount = useSettingsStore((s) => s.showRemainingCount);

  const [lockArmed, setLockArmed] = useState(false);

  const derived = useMemo(
    () => (activeGame ? getBoardDerivedState(activeGame.grid) : null),
    [activeGame],
  );

  if (!activeGame || !derived) return null;

  const isPlaying = activeGame.status === 'playing';

  const handleDigitClick = (digit: number): void => {
    if (!isPlaying) return;
    if (lockArmed) {
      soundEngine.playTap();
      setLockedDigit(digit);
      setLockArmed(false);
      return;
    }
    if (lockedDigit !== null) {
      soundEngine.playTap();
      toggleLockedDigit(digit);
      return;
    }
    if (selectedCell !== null && (activeGame.givens[selectedCell] ?? 0) === 0) {
      if (notesMode) {
        if ((activeGame.grid[selectedCell] ?? 0) === 0) soundEngine.playNote();
      } else {
        soundEngine.playDigit(digit);
      }
    }
    inputDigit(digit);
  };

  const handleDigitDoubleClick = (digit: number): void => {
    if (!isPlaying) return;
    soundEngine.playTap();
    setLockArmed(false);
    toggleLockedDigit(digit);
  };

  const handleLockToggle = (): void => {
    if (!isPlaying) return;
    soundEngine.playTap();
    if (lockedDigit !== null) {
      setLockedDigit(null);
      setLockArmed(false);
      return;
    }
    if (selectedCell !== null) {
      const val = activeGame.grid[selectedCell] ?? 0;
      if (val >= 1 && val <= 9) {
        setLockedDigit(val);
        setLockArmed(false);
        return;
      }
    }
    setLockArmed((prev) => !prev);
  };

  const isLockPressed = lockedDigit !== null || lockArmed;

  return (
    <div className="number-pad" role="group" aria-label="數字鍵盤">
      {DIGITS.map((digit) => {
        const remaining = derived.remainingByDigit[digit] ?? 0;
        const completed = derived.completedDigits[digit] ?? false;
        const isLocked = lockedDigit === digit;

        return (
          <button
            key={digit}
            type="button"
            disabled={!isPlaying}
            className={`num-btn ${completed ? 'is-completed' : ''} ${isLocked ? 'is-locked' : ''}`}
            aria-label={`數字 ${digit}${showRemainingCount ? `，剩餘 ${remaining} 格` : ''}`}
            aria-pressed={isLocked}
            onClick={() => handleDigitClick(digit)}
            onDoubleClick={() => handleDigitDoubleClick(digit)}
          >
            <span className="num-digit">{digit}</span>
            {showRemainingCount && (
              <span className="num-remaining" aria-hidden="true">
                {remaining}
              </span>
            )}
          </button>
        );
      })}

      <button
        type="button"
        disabled={!isPlaying}
        className={`lock-btn ${lockedDigit !== null ? 'is-active' : lockArmed ? 'is-armed' : ''}`}
        aria-pressed={isLockPressed}
        onClick={handleLockToggle}
      >
        <span aria-hidden="true">{lockedDigit !== null ? '🔒' : '🔓'}</span>
        <span>
          {lockedDigit !== null
            ? `鎖定 ${lockedDigit}`
            : lockArmed
              ? '選數字'
              : '鎖定連填'}
        </span>
      </button>
    </div>
  );
}
