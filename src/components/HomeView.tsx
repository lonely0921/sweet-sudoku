import { useState } from 'react';
import { DESSERTS, DIFFICULTY_META } from '../data/desserts.ts';
import { getDailyDifficulty } from '../engine/generator.ts';
import { DIFFICULTIES, type Difficulty } from '../engine/types.ts';
import { useGameStore } from '../store/gameStore.ts';
import { computeDailyStreak, getTodayDateKey, useMetaStore } from '../store/metaStore.ts';
import { useSettingsStore } from '../store/settingsStore.ts';
import { formatTime } from '../utils/formatTime.ts';
import type { AlbumTab } from './AlbumModal.tsx';

export interface HomeViewProps {
  onEnterGame: () => void;
  onOpenSettings: () => void;
  onOpenDailyCalendar: () => void;
  onOpenAlbum: (tab: AlbumTab) => void;
}

export function HomeView({
  onEnterGame,
  onOpenSettings,
  onOpenDailyCalendar,
  onOpenAlbum,
}: HomeViewProps) {
  const savedFreeSummary = useGameStore((s) => s.savedFreeSummary);
  const savedDailySummary = useGameStore((s) => s.savedDailySummary);
  const startFreeGame = useGameStore((s) => s.startFreeGame);
  const startDailyGame = useGameStore((s) => s.startDailyGame);
  const resumeSavedGame = useGameStore((s) => s.resumeSavedGame);
  const dailyHistory = useMetaStore((s) => s.dailyHistory);
  const album = useMetaStore((s) => s.album);
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const toggleSound = useSettingsStore((s) => s.toggleSound);

  const [pendingDifficulty, setPendingDifficulty] = useState<Difficulty | null>(null);

  const todayKey = getTodayDateKey();
  const dailyDifficulty = getDailyDifficulty(todayKey);
  const dailyMeta = DIFFICULTY_META[dailyDifficulty];
  const isTodayCompleted = Boolean(dailyHistory[todayKey]);
  const isTodayInProgress =
    savedDailySummary?.dateKey === todayKey && savedDailySummary.status !== 'won';

  const hasUnfinishedFree = Boolean(savedFreeSummary && savedFreeSummary.status !== 'won');
  const streak = computeDailyStreak(dailyHistory, todayKey);
  const unlockedCount = Object.keys(album).length;

  const launchFreeGame = (difficulty: Difficulty): void => {
    setPendingDifficulty(null);
    onEnterGame();
    void startFreeGame(difficulty);
  };

  const handleSelectDifficulty = (difficulty: Difficulty): void => {
    if (hasUnfinishedFree) {
      setPendingDifficulty(difficulty);
      return;
    }
    launchFreeGame(difficulty);
  };

  const handleResumeFree = (): void => {
    if (resumeSavedGame('free')) {
      onEnterGame();
    }
  };

  const handleStartDaily = (): void => {
    onEnterGame();
    void startDailyGame(todayKey);
  };

  return (
    <main className="home-shell">
      <div className="home-container">
        <header className="home-header">
          <div className="home-brand">
            <h1 className="home-title">🍰 甜點數獨</h1>
            <p className="home-subtitle">Sweet Sudoku・純粹推理的療癒甜品時光</p>
          </div>
          <div className="home-header-actions">
            <button
              type="button"
              className="icon-circle-btn"
              onClick={toggleSound}
              aria-label="靜音切換"
              aria-pressed={soundEnabled}
            >
              {soundEnabled ? '🔊' : '🔇'}
            </button>
            <button
              type="button"
              className="icon-circle-btn"
              onClick={onOpenSettings}
              aria-label="開啟設定"
            >
              ⚙
            </button>
          </div>
        </header>

        {hasUnfinishedFree && savedFreeSummary && (
          <button
            type="button"
            className="resume-card"
            onClick={handleResumeFree}
          >
            <div>
              <div className="card-kicker">自由模式存檔</div>
              <div className="card-title">
                繼續 {DIFFICULTY_META[savedFreeSummary.difficulty].label}・
                {DIFFICULTY_META[savedFreeSummary.difficulty].dessertName}
              </div>
              <div className="card-meta">
                已進行 {formatTime(savedFreeSummary.elapsedSeconds)}
              </div>
            </div>
            <span className="pill-cta">繼續遊玩</span>
          </button>
        )}

        <button type="button" className="daily-card" onClick={handleStartDaily}>
          <div>
            <div className="card-kicker">每日甜點挑戰・{todayKey}</div>
            <div className="card-title">
              今日題目：{dailyMeta.label}・{dailyMeta.dessertName}
            </div>
            <div className="card-meta">
              {isTodayCompleted
                ? '今日挑戰已完成 ✨ 可再次挑戰刷新紀錄'
                : isTodayInProgress
                  ? `進行中 (${formatTime(savedDailySummary?.elapsedSeconds ?? 0)})・獨立存檔不覆蓋自由模式`
                  : '離線同步每日一題・完成收集甜點印章'}
            </div>
          </div>
          <span className={`pill-cta ${isTodayCompleted ? 'pill-cta-matcha' : ''}`}>
            {isTodayCompleted ? '已完成' : isTodayInProgress ? '繼續' : '挑戰'}
          </span>
        </button>

        <nav className="quick-actions-grid" aria-label="挑戰與收集功能">
          <button type="button" className="quick-action-btn" onClick={onOpenDailyCalendar}>
            <span className="quick-action-icon" aria-hidden="true">
              📅
            </span>
            <span className="quick-action-title">每日月曆</span>
            <span className="quick-action-meta">
              {streak.current > 0 ? `🔥 ${streak.current} 天` : '打卡補玩'}
            </span>
          </button>

          <button
            type="button"
            className="quick-action-btn"
            onClick={() => onOpenAlbum('album')}
          >
            <span className="quick-action-icon" aria-hidden="true">
              🍰
            </span>
            <span className="quick-action-title">甜點圖鑑</span>
            <span className="quick-action-meta">
              {unlockedCount} / {DESSERTS.length}
            </span>
          </button>

          <button
            type="button"
            className="quick-action-btn"
            onClick={() => onOpenAlbum('stats')}
          >
            <span className="quick-action-icon" aria-hidden="true">
              📊
            </span>
            <span className="quick-action-title">遊戲統計</span>
            <span className="quick-action-meta">勝率與紀錄</span>
          </button>
        </nav>

        {pendingDifficulty && (
          <div className="confirm-banner" role="alert">
            <span>
              目前還有一局進行中的「{DIFFICULTY_META[savedFreeSummary!.difficulty].label}」自由對局，開啟新局將會覆蓋自由模式存檔（不影響每日挑戰）。確定開始「
              {DIFFICULTY_META[pendingDifficulty].label}」新局嗎？
            </span>
            <div className="confirm-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPendingDifficulty(null)}
              >
                保留進度
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => launchFreeGame(pendingDifficulty)}
              >
                開始新局
              </button>
            </div>
          </div>
        )}

        <section aria-label="選擇難度開始新局">
          <h2 className="section-heading">自由模式・選擇甜點難度</h2>
          <div className="difficulty-grid">
            {DIFFICULTIES.map((diff) => {
              const meta = DIFFICULTY_META[diff];
              return (
                <button
                  key={diff}
                  type="button"
                  className="difficulty-btn"
                  onClick={() => handleSelectDifficulty(diff)}
                >
                  <span className="difficulty-stars" aria-hidden="true">
                    {'★'.repeat(meta.stars)}
                    {'☆'.repeat(4 - meta.stars)}
                  </span>
                  <span className="difficulty-name">{meta.label}</span>
                  <span className="difficulty-dessert">{meta.dessertName}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
