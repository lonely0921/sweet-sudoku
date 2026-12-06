import { useEffect, useRef } from 'react';
import { soundEngine } from '../audio/sound.ts';
import { analyzeBoard } from '../engine/conflicts.ts';
import { type CheckBanner, type GameStatus, useGameStore } from '../store/gameStore.ts';

export function useGameAudio(): void {
  const activeGame = useGameStore((s) => s.activeGame);
  const checkBanner = useGameStore((s) => s.checkBanner);
  const newlyCompletedUnits = useGameStore((s) => s.newlyCompletedUnits);

  const prevGameIdRef = useRef<string | null>(null);
  const prevStatusRef = useRef<GameStatus | null>(null);
  const prevConflictsRef = useRef<number>(0);
  const prevBannerRef = useRef<CheckBanner | null>(null);

  // Unlock iOS Safari AudioContext on first user gesture
  useEffect(() => {
    const unlock = (): void => {
      soundEngine.unlockAudio();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    if (!activeGame) {
      prevGameIdRef.current = null;
      prevStatusRef.current = null;
      prevConflictsRef.current = 0;
      prevBannerRef.current = null;
      return;
    }

    const conflictCount = analyzeBoard(activeGame.grid).conflictCells.size;

    // Switching or loading a different game should not play transition SFX
    if (prevGameIdRef.current !== activeGame.id) {
      prevGameIdRef.current = activeGame.id;
      prevStatusRef.current = activeGame.status;
      prevConflictsRef.current = conflictCount;
      prevBannerRef.current = checkBanner;
      return;
    }

    const prevStatus = prevStatusRef.current;
    if (prevStatus === 'playing' && activeGame.status === 'won') {
      soundEngine.playVictory();
    } else if (
      newlyCompletedUnits.rows.length +
        newlyCompletedUnits.cols.length +
        newlyCompletedUnits.boxes.length >
      0
    ) {
      soundEngine.playUnitComplete();
    } else if (conflictCount > prevConflictsRef.current) {
      soundEngine.playConflict();
    }

    if (checkBanner && checkBanner !== prevBannerRef.current) {
      if (checkBanner.type === 'clean') {
        soundEngine.playCheckClean();
      } else {
        soundEngine.playConflict();
      }
    }

    prevStatusRef.current = activeGame.status;
    prevConflictsRef.current = conflictCount;
    prevBannerRef.current = checkBanner;
  }, [activeGame, checkBanner, newlyCompletedUnits]);
}
