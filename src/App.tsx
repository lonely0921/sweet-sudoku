import { useEffect, useMemo, useState } from 'react';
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
import { computeNakedSingleAutoFinish } from './engine/conflicts.ts';
import { buildShareUrl, buildSharedPuzzle } from './engine/shareCode.ts';
import { useGameAudio } from './hooks/useGameAudio.ts';
import { useGameLifecycle } from './hooks/useGameLifecycle.ts';
import { useThemeSync } from './hooks/useThemeSync.ts';
import { useWakeLock } from './hooks/useWakeLock.ts';
import { useGameStore } from './store/gameStore.ts';
import { useSettingsStore } from './store/settingsStore.ts';

interface SharedBootState {
  initialView: 'home' | 'game';
  toast: string | null;
}

let handledQueryParam: string | null = null;
let cachedBootState: SharedBootState | null = null;

function resolveInitialShareState(): SharedBootState {
  if (typeof window === 'undefined') {
    return { initialView: 'home', toast: null };
  }
  const param = new URLSearchParams(window.location.search).get('p');
  if (!param) {
    return { initialView: 'home', toast: null };
  }
  if (handledQueryParam === param && cachedBootState) {
    return cachedBootState;
  }

  handledQueryParam = param;
  const parsed = buildSharedPuzzle(param);
  if (parsed) {
    useGameStore.getState().startSharedPuzzle(parsed);
    cachedBootState = {
      initialView: 'game',
      toast: '已載入親友分享題目 🍰',
    };
  } else {
    cachedBootState = {
      initialView: 'home',
      toast: '分享連結無效或題目沒有唯一解',
    };
  }
  return cachedBootState;
}

export default function App() {
  useThemeSync();
  useGameAudio();

  const activeGame = useGameStore((s) => s.activeGame);
  const isLoading = useGameStore((s) => s.isLoading);
  const checkBanner = useGameStore((s) => s.checkBanner);
  const clearCheckFeedback = useGameStore((s) => s.clearCheckFeedback);
  const startFreeGame = useGameStore((s) => s.startFreeGame);
  const startDailyGame = useGameStore((s) => s.startDailyGame);
  const autoFinish = useGameStore((s) => s.autoFinish);
  const keepScreenAwake = useSettingsStore((s) => s.keepScreenAwake);
  const autoFinishPrompt = useSettingsStore((s) => s.autoFinishPrompt);

  const autoFinishReadyCount = useMemo(() => {
    if (!activeGame || activeGame.status !== 'playing' || !autoFinishPrompt) return 0;
    const solved = computeNakedSingleAutoFinish(activeGame.grid);
    if (!solved) return 0;
    return activeGame.grid.reduce((cnt, v) => (v === 0 ? cnt + 1 : cnt), 0);
  }, [activeGame, autoFinishPrompt]);

  const [bootState] = useState<SharedBootState>(resolveInitialShareState);
  const [view, setView] = useState<'home' | 'game'>(bootState.initialView);
  const [infoToast, setInfoToast] = useState<string | null>(bootState.toast);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dailyModalOpen, setDailyModalOpen] = useState(false);
  const [albumModalTab, setAlbumModalTab] = useState<AlbumTab | null>(null);
  const [dismissedVictoryId, setDismissedVictoryId] = useState<string | null>(null);

  // Clean ?p= from URL bar after shared puzzle loads so page reloads preserve local progress
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (url.searchParams.has('p')) {
      url.searchParams.delete('p');
      window.history.replaceState(null, '', url.toString());
    }
  }, []);

  // Auto-dismiss transient info toast after 3.5 seconds
  useEffect(() => {
    if (!infoToast) return;
    const id = window.setTimeout(() => {
      setInfoToast(null);
    }, 3500);
    return () => {
      window.clearTimeout(id);
    };
  }, [infoToast]);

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
  useWakeLock(view === 'game' && activeGame?.status === 'playing' && keepScreenAwake);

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

  const handleSharePuzzle = async (): Promise<boolean> => {
    if (!activeGame) return false;
    const shareUrl = buildShareUrl(
      activeGame.givens,
      typeof window !== 'undefined' ? window.location.href : undefined,
    );

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: '甜點數獨 Sweet Sudoku 挑戰 🍰',
          text: '來解解看這道甜點數獨，比比看誰更快過關！',
          url: shareUrl,
        });
        setInfoToast('已開啟系統分享面板 🍰');
        return true;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return false;
        }
        // Fall through to clipboard copy if Web Share API failed
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setInfoToast('已複製題目連結！傳給親友一起挑戰 🍰');
        return true;
      } catch {
        setInfoToast('無法自動複製，請確認瀏覽器剪貼簿權限或於 HTTPS 環境使用');
        return false;
      }
    }

    setInfoToast('此環境不支援自動複製連結');
    return false;
  };

  return (
    <>
      {infoToast && (
        <div role="status" className="check-toast info-toast anim-toast-in">
          <span>{infoToast}</span>
          <button
            type="button"
            className="check-toast-close"
            onClick={() => setInfoToast(null)}
            aria-label="關閉提示"
          >
            ✕
          </button>
        </div>
      )}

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
              {autoFinishReadyCount > 0 && (
                <button
                  type="button"
                  className="autofinish-pill"
                  onClick={() => {
                    autoFinish();
                  }}
                >
                  ✨ 一鍵收尾（剩 {autoFinishReadyCount} 格）
                </button>
              )}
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
        onSharePuzzle={activeGame ? handleSharePuzzle : undefined}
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
          onSharePuzzle={handleSharePuzzle}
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
