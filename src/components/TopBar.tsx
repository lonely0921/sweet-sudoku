import { DIFFICULTY_META } from '../data/desserts.ts';
import { useGameStore } from '../store/gameStore.ts';
import { formatTime } from '../utils/formatTime.ts';

export interface TopBarProps {
  variant: 'portrait' | 'inline';
  onGoHome: () => void;
  onOpenSettings: () => void;
}

export function TopBar({ variant, onGoHome, onOpenSettings }: TopBarProps) {
  const activeGame = useGameStore((s) => s.activeGame);
  const pauseGame = useGameStore((s) => s.pauseGame);
  const resumeGame = useGameStore((s) => s.resumeGame);

  if (!activeGame) return null;

  const meta = DIFFICULTY_META[activeGame.difficulty];
  const modeLabel =
    activeGame.mode === 'daily' && activeGame.dateKey
      ? `每日 ${activeGame.dateKey.slice(5).replace('-', '/')}・${meta.label}`
      : `${meta.label}・${meta.dessertName}`;

  const isPaused = activeGame.status === 'paused';
  const isWon = activeGame.status === 'won';

  return (
    <header
      className={`top-bar ${variant === 'portrait' ? 'top-bar-portrait' : 'top-bar-desktop-inline'}`}
    >
      <div className="top-bar-left">
        <button type="button" className="top-btn" onClick={onGoHome} aria-label="返回首頁">
          ← 首頁
        </button>
        <span className="mode-pill">{modeLabel}</span>
      </div>

      <div className="top-bar-right">
        <span className="timer-pill" aria-label={`計時 ${formatTime(activeGame.elapsedSeconds)}`}>
          {formatTime(activeGame.elapsedSeconds)}
        </span>
        {!isWon && (
          <button
            type="button"
            className="top-btn"
            onClick={isPaused ? resumeGame : pauseGame}
            aria-label={isPaused ? '繼續遊玩' : '暫停遊戲'}
          >
            {isPaused ? '▶' : '❚❚'}
          </button>
        )}
        <button type="button" className="top-btn" onClick={onOpenSettings} aria-label="設定">
          ⚙
        </button>
      </div>
    </header>
  );
}
