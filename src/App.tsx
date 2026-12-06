import { useState } from 'react';
import { ActionBar } from './components/ActionBar.tsx';
import { HomeView } from './components/HomeView.tsx';
import { NumberPad } from './components/NumberPad.tsx';
import { SettingsModal } from './components/SettingsModal.tsx';
import { SudokuBoard } from './components/SudokuBoard.tsx';
import { TopBar } from './components/TopBar.tsx';
import { useGameLifecycle } from './hooks/useGameLifecycle.ts';
import { useThemeSync } from './hooks/useThemeSync.ts';
import { useGameStore } from './store/gameStore.ts';

export default function App() {
  useThemeSync();

  const activeGame = useGameStore((s) => s.activeGame);
  const isLoading = useGameStore((s) => s.isLoading);
  const checkBanner = useGameStore((s) => s.checkBanner);
  const clearCheckFeedback = useGameStore((s) => s.clearCheckFeedback);

  const [view, setView] = useState<'home' | 'game'>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);

  useGameLifecycle(settingsOpen || view !== 'game');

  const handleGoHome = (): void => {
    setView('home');
  };

  const handleEnterGame = (): void => {
    setView('game');
  };

  return (
    <>
      {view === 'home' ? (
        <HomeView
          onEnterGame={handleEnterGame}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      ) : isLoading ? (
        <main className="loading-shell" aria-busy="true">
          <div className="overlay-badge">烤箱預熱中 🍓</div>
          <h2 className="overlay-title">正在準備專屬數獨甜點…</h2>
        </main>
      ) : activeGame ? (
        <main className="game-shell">
          <TopBar
            variant="portrait"
            onGoHome={handleGoHome}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          {checkBanner && (
            <div
              role="status"
              className={`check-toast anim-toast-in ${
                checkBanner.type === 'clean' ? 'check-toast-clean' : 'check-toast-errors'
              }`}
            >
              <span>
                {checkBanner.type === 'clean'
                  ? '目前已填數字全部正確 ✨'
                  : `目前有 ${checkBanner.errorCount} 格與正確答案不符`}
              </span>
              <button
                type="button"
                className="check-toast-close"
                onClick={clearCheckFeedback}
                aria-label="關閉檢查提示"
              >
                ✕
              </button>
            </div>
          )}

          <div className="game-workspace">
            <div className="board-column">
              <SudokuBoard onGoHome={handleGoHome} />
            </div>

            <div className="controls-column">
              <TopBar
                variant="inline"
                onGoHome={handleGoHome}
                onOpenSettings={() => setSettingsOpen(true)}
              />
              <ActionBar />
              <NumberPad />
            </div>
          </div>
        </main>
      ) : (
        <HomeView
          onEnterGame={handleEnterGame}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        showRestartOption={view === 'game' && activeGame !== null}
      />
    </>
  );
}
