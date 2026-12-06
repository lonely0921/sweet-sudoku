import { soundEngine } from '../audio/sound.ts';
import { useGameStore } from '../store/gameStore.ts';

export function ActionBar() {
  const activeGame = useGameStore((s) => s.activeGame);
  const notesMode = useGameStore((s) => s.notesMode);
  const undo = useGameStore((s) => s.undo);
  const redo = useGameStore((s) => s.redo);
  const eraseSelected = useGameStore((s) => s.eraseSelected);
  const toggleNotesMode = useGameStore((s) => s.toggleNotesMode);
  const checkErrors = useGameStore((s) => s.checkErrors);

  if (!activeGame) return null;

  const isPlaying = activeGame.status === 'playing';
  const canUndo = isPlaying && activeGame.historyIndex >= 0;
  const canRedo = isPlaying && activeGame.historyIndex < activeGame.history.length - 1;

  return (
    <div className="action-bar" role="toolbar" aria-label="遊戲操作工具列">
      <button
        type="button"
        className="action-btn"
        onClick={() => {
          soundEngine.playTap();
          undo();
        }}
        disabled={!canUndo}
      >
        <span className="action-icon" aria-hidden="true">
          ↩
        </span>
        <span className="action-label">復原</span>
      </button>

      <button
        type="button"
        className="action-btn"
        onClick={() => {
          soundEngine.playTap();
          redo();
        }}
        disabled={!canRedo}
      >
        <span className="action-icon" aria-hidden="true">
          ↪
        </span>
        <span className="action-label">重做</span>
      </button>

      <button
        type="button"
        className="action-btn"
        onClick={() => {
          soundEngine.playErase();
          eraseSelected();
        }}
        disabled={!isPlaying}
      >
        <span className="action-icon" aria-hidden="true">
          ⌫
        </span>
        <span className="action-label">擦除</span>
      </button>

      <button
        type="button"
        className={`action-btn ${notesMode ? 'is-active' : ''}`}
        aria-pressed={notesMode}
        onClick={() => {
          soundEngine.playTap();
          toggleNotesMode();
        }}
        disabled={!isPlaying}
      >
        <span className="action-icon" aria-hidden="true">
          ✎
        </span>
        <span className="action-label">筆記</span>
      </button>

      <button
        type="button"
        className="action-btn"
        onClick={checkErrors}
        disabled={!isPlaying}
      >
        <span className="action-icon" aria-hidden="true">
          ✓
        </span>
        <span className="action-label">檢查錯誤</span>
      </button>
    </div>
  );
}
