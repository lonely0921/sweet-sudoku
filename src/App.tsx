import { useState } from 'react';
import { ActionBar } from './components/ActionBar.tsx';
import { AlbumModal, type AlbumTab } from './components/AlbumModal.tsx';
import { DailyCalendarModal } from './components/DailyCalendarModal.tsx';
import { HomeView } from './components/HomeView.tsx';
import { NumberPad } from './components/NumberPad.tsx';
import { PwaUpdateBanner } from './components/PwaUpdateBanner.tsx';
import { SettingsModal } from './components/SettingsModal.tsx';
import { SudokuBoard } from './components/SudokuBoard.tsx';
import { TopBar } from './components/TopBar.tsx';
import { VictoryModal } from './components/VictoryModal.tsx';
import { useGameAudio } from './hooks/useGameAudio.ts';
import { useGameLifecycle } from './hooks/useGameLifecycle.ts';
import { useThemeSync } from './hooks/useThemeSync.ts';
import { useGameStore } from './store/gameStore.ts';

export default function App() {
  useThemeSync();
  useGameAudio();

  const activeGame = useGameStore((s) => s.activeGame);
  const isLoading = useGameStore((s) => s.isLoading);
  const checkBanner = useGameStore((s) => s.checkBanner);
  const clearCheckFeedback = useGameStore((s) => s.clearCheckFeedback);
  const startFreeGame = useGameStore((s) => s.startFreeGame);
  const startDailyGame = useGameStore((s) => s.startDailyGame);

  const [view, setView] = useState<'home' | 'game'>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dailyModalOpen, setDailyModalOpen] = useState(false);
  const [albumModalTab, setAlbumModalTab] = useState<AlbumTab | null>(null);
  const [dismissedVictoryId, setDismissedVictoryId] = useState<string | null>(null);

  const isVictoryModalOpen =
    view === 'game' &&
    activeGame?.status === 'won' &&
    dismissedVictoryId !== activeGame.id &&
    albumModalTab === null;

  const isAnyModalOpen =
    settingsOpen ||
    dailyModalOpen ||
    albumModalTab !== null ||
    isVictoryModalOpen ||
    view !== 'game';

  useGameLifecycle(isAnyModalOpen);

  const handleGoHome = (): void => {
    setView('home');
  };

  const handleEnterGame = (): void => {
    setDismissedVictoryId(null);
    setView('game');
  };

  const handleStartDailyFromCalendar = (dateKey: string): void => {
    setDismissedVictoryId(null);
    setView('game');
    void startDailyGame(dateKey);
  };

  return (
    <>
      {view === 'home' ? (
        <HomeView
          onEnterGame={handleEnterGame}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenDailyCalendar={() => setDailyModalOpen(true)}
          onOpenAlbum={(tab) => setAlbumModalTab(tab)}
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
              <SudokuBoard
                isVictoryDismissed={dismissedVictoryId === activeGame.id}
                onReopenVictory={() => setDismissedVictoryId(null)}
              />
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
          onOpenDailyCalendar={() => setDailyModalOpen(true)}
          onOpenAlbum={(tab) => setAlbumModalTab(tab)}
        />
      )}

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        showRestartOption={view === 'game' && activeGame !== null}
      />

      {dailyModalOpen && (
        <DailyCalendarModal
          onClose={() => setDailyModalOpen(false)}
          onStartDaily={handleStartDailyFromCalendar}
        />
      )}

      {albumModalTab !== null && (
        <AlbumModal
          key={albumModalTab}
          initialTab={albumModalTab}
          onClose={() => setAlbumModalTab(null)}
        />
      )}

      {activeGame && (
        <VictoryModal
          isOpen={isVictoryModalOpen}
          mode={activeGame.mode}
          difficulty={activeGame.difficulty}
          elapsedSeconds={activeGame.elapsedSeconds}
          usedCheckErrors={activeGame.usedCheckErrors}
          reward={activeGame.lastReward}
          onPlayAgain={() => {
            setDismissedVictoryId(null);
            void startFreeGame(activeGame.difficulty);
          }}
          onOpenAlbum={() => setAlbumModalTab('album')}
          onGoHome={() => {
            setDismissedVictoryId(activeGame.id);
            setView('home');
          }}
          onClose={() => setDismissedVictoryId(activeGame.id)}
        />
      )}

      <PwaUpdateBanner />
    </>
  );
}
