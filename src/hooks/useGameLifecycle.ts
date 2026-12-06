import { useEffect } from 'react';
import { puzzlePool } from '../engine/puzzlePool.ts';
import { useGameStore } from '../store/gameStore.ts';
import { useSettingsStore } from '../store/settingsStore.ts';

export function useGameLifecycle(isModalOpen: boolean): void {
  const status = useGameStore((s) => s.activeGame?.status ?? null);
  const autoPauseOnHidden = useSettingsStore((s) => s.autoPauseOnHidden);

  // Pre-warm puzzle worker pool once on app mount
  useEffect(() => {
    puzzlePool.warmUp();
  }, []);

  // 1-second gameplay timer
  useEffect(() => {
    if (status !== 'playing' || isModalOpen) return;
    const id = window.setInterval(() => {
      useGameStore.getState().tickSecond();
    }, 1000);
    return () => {
      window.clearInterval(id);
    };
  }, [status, isModalOpen]);

  // Auto-pause when tab becomes hidden or page hides (iOS Safari backgrounding)
  useEffect(() => {
    if (!autoPauseOnHidden) return;

    const handleHide = (): void => {
      const curr = useGameStore.getState().activeGame;
      if (curr?.status === 'playing') {
        useGameStore.getState().pauseGame();
      }
    };

    const handleVisibility = (): void => {
      if (document.hidden) {
        handleHide();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handleHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handleHide);
    };
  }, [autoPauseOnHidden]);

  // Global keyboard shortcuts for desktop & iPad external keyboard
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (isModalOpen) return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      const store = useGameStore.getState();
      const game = store.activeGame;
      if (!game) return;

      const isMod = event.metaKey || event.ctrlKey;
      const key = event.key;

      // Undo / Redo
      if (isMod && !event.altKey) {
        if (key.toLowerCase() === 'z') {
          event.preventDefault();
          if (event.shiftKey) {
            store.redo();
          } else {
            store.undo();
          }
          return;
        }
        if (key.toLowerCase() === 'y') {
          event.preventDefault();
          store.redo();
          return;
        }
      }

      if (isMod || event.altKey) return;

      // Space: toggle pause/resume when not focused on a button
      if (key === ' ') {
        if (target?.tagName === 'BUTTON') return;
        if (game.status === 'playing') {
          event.preventDefault();
          store.pauseGame();
        } else if (game.status === 'paused') {
          event.preventDefault();
          store.resumeGame();
        }
        return;
      }

      if (game.status !== 'playing') return;

      // Movement (Arrows + WASD)
      let dr = 0;
      let dc = 0;
      if (key === 'ArrowUp' || key === 'w' || key === 'W') dr = -1;
      else if (key === 'ArrowDown' || key === 's' || key === 'S') dr = 1;
      else if (key === 'ArrowLeft' || key === 'a' || key === 'A') dc = -1;
      else if (key === 'ArrowRight' || key === 'd' || key === 'D') dc = 1;

      if (dr !== 0 || dc !== 0) {
        event.preventDefault();
        const current = store.selectedCell;
        if (current === null) {
          store.selectCell(0);
          return;
        }
        const r = Math.min(8, Math.max(0, Math.floor(current / 9) + dr));
        const c = Math.min(8, Math.max(0, (current % 9) + dc));
        store.selectCell(r * 9 + c);
        return;
      }

      // Digits 1-9
      if (key >= '1' && key <= '9') {
        const digit = Number(key);
        if (store.lockedDigit !== null) {
          store.setLockedDigit(digit);
        } else {
          store.inputDigit(digit);
        }
        return;
      }

      // Erase
      if (key === 'Backspace' || key === 'Delete' || key === '0') {
        event.preventDefault();
        store.eraseSelected();
        return;
      }

      // Toggle notes mode
      if (key === 'n' || key === 'N') {
        store.toggleNotesMode();
        return;
      }

      // Bare Y for redo
      if (key === 'y' || key === 'Y') {
        store.redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModalOpen]);
}
