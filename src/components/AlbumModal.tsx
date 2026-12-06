import { useEffect, useMemo, useState } from 'react';
import { DessertIcon } from '../data/dessertIcons.tsx';
import {
  DESSERTS,
  DIFFICULTY_META,
  type DessertItem,
  getDessertById,
} from '../data/desserts.ts';
import { DIFFICULTIES, type Difficulty } from '../engine/types.ts';
import { computeDailyStreak, getTodayDateKey, useMetaStore } from '../store/metaStore.ts';
import { formatTime } from '../utils/formatTime.ts';

export type AlbumTab = 'album' | 'stats';

export interface AlbumModalProps {
  initialTab: AlbumTab;
  onClose: () => void;
}

export function AlbumModal({ initialTab, onClose }: AlbumModalProps) {
  const album = useMetaStore((s) => s.album);
  const stats = useMetaStore((s) => s.stats);
  const dailyHistory = useMetaStore((s) => s.dailyHistory);

  const [tab, setTab] = useState<AlbumTab>(initialTab);
  const [filter, setFilter] = useState<Difficulty | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const unlockedCount = Object.keys(album).length;
  const filteredDesserts = useMemo(
    () => (filter === 'all' ? DESSERTS : DESSERTS.filter((d) => d.difficulty === filter)),
    [filter],
  );

  const selectedDessert: DessertItem | undefined = selectedId
    ? getDessertById(selectedId)
    : undefined;
  const selectedEntry = selectedDessert ? album[selectedDessert.id] : undefined;

  const totalCompleted = DIFFICULTIES.reduce((sum, d) => sum + stats[d].completed, 0);
  const totalZeroCheck = DIFFICULTIES.reduce((sum, d) => sum + stats[d].zeroCheckClears, 0);
  const streak = computeDailyStreak(dailyHistory, getTodayDateKey());

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card modal-card-wide anim-modal-in"
        role="dialog"
        aria-modal="true"
        aria-label="甜點圖鑑與統計"
      >
        <div className="modal-header">
          <h2 className="modal-title">
            {tab === 'album' ? '🍰 甜點收集圖鑑' : '📊 遊戲統計'}
          </h2>
          <button
            type="button"
            className="top-btn"
            onClick={onClose}
            aria-label="關閉圖鑑與統計"
          >
            ✕
          </button>
        </div>

        <div className="modal-tabs" role="tablist" aria-label="分頁切換">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'album'}
            className={`modal-tab ${tab === 'album' ? 'is-active' : ''}`}
            onClick={() => setTab('album')}
          >
            甜點圖鑑 ({unlockedCount} / {DESSERTS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'stats'}
            className={`modal-tab ${tab === 'stats' ? 'is-active' : ''}`}
            onClick={() => setTab('stats')}
          >
            遊戲統計
          </button>
        </div>

        {tab === 'album' ? (
          <div className="album-section">
            <div className="album-progress-row">
              <span>收集進度：{unlockedCount} / {DESSERTS.length}</span>
              <span>{Math.round((unlockedCount / DESSERTS.length) * 100)}%</span>
            </div>
            <div className="album-progress-track" aria-hidden="true">
              <div
                className="album-progress-fill"
                style={{ width: `${(unlockedCount / DESSERTS.length) * 100}%` }}
              />
            </div>

            <div className="filter-chips" role="group" aria-label="難度篩選">
              <button
                type="button"
                className={`filter-chip ${filter === 'all' ? 'is-active' : ''}`}
                aria-pressed={filter === 'all'}
                onClick={() => setFilter('all')}
              >
                全部
              </button>
              {DIFFICULTIES.map((diff) => (
                <button
                  key={diff}
                  type="button"
                  className={`filter-chip ${filter === diff ? 'is-active' : ''}`}
                  aria-pressed={filter === diff}
                  onClick={() => setFilter(diff)}
                >
                  {DIFFICULTY_META[diff].label}
                </button>
              ))}
            </div>

            {selectedDessert && selectedEntry && (
              <div className="dessert-spotlight">
                <DessertIcon dessertId={selectedDessert.id} size={76} />
                <div className="dessert-spotlight-body">
                  <div className="card-kicker">
                    {selectedDessert.tierLabel}・品嚐 {selectedEntry.count} 次
                  </div>
                  <div className="card-title">{selectedDessert.name}</div>
                  <p className="dessert-quote">{selectedDessert.quote}</p>
                  <div className="card-meta">
                    首次解鎖：{selectedEntry.unlockedAt.slice(0, 10)}
                  </div>
                </div>
              </div>
            )}

            <div className="album-grid">
              {filteredDesserts.map((dessert) => {
                const entry = album[dessert.id];
                const isUnlocked = Boolean(entry);
                const isSelected = selectedId === dessert.id;

                return (
                  <button
                    key={dessert.id}
                    type="button"
                    className={`album-card ${isUnlocked ? 'is-unlocked' : 'is-locked'} ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => {
                      if (isUnlocked) {
                        setSelectedId(isSelected ? null : dessert.id);
                      }
                    }}
                    aria-label={
                      isUnlocked
                        ? `${dessert.name}，已品嚐 ${entry?.count ?? 1} 次`
                        : `未解鎖甜點，通關${DIFFICULTY_META[dessert.difficulty].label}難度解鎖`
                    }
                  >
                    <DessertIcon dessertId={dessert.id} locked={!isUnlocked} size={52} />
                    <span className="album-card-name">
                      {isUnlocked ? dessert.name : '???'}
                    </span>
                    <span className="album-card-meta">
                      {isUnlocked
                        ? `×${entry?.count ?? 1}`
                        : DIFFICULTY_META[dessert.difficulty].label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="stats-section">
            <div className="stats-summary-grid">
              <div className="stat-box">
                <span className="stat-label">總完成局數</span>
                <strong className="stat-value">{totalCompleted}</strong>
              </div>
              <div className="stat-box">
                <span className="stat-label">零檢查通關</span>
                <strong className="stat-value">{totalZeroCheck}</strong>
              </div>
              <div className="stat-box">
                <span className="stat-label">每日連勝</span>
                <strong className="stat-value">{streak.current} 天</strong>
              </div>
              <div className="stat-box">
                <span className="stat-label">已收集甜點</span>
                <strong className="stat-value">
                  {unlockedCount}/{DESSERTS.length}
                </strong>
              </div>
            </div>

            <div className="stats-list">
              {DIFFICULTIES.map((diff) => {
                const meta = DIFFICULTY_META[diff];
                const st = stats[diff];
                const winRate =
                  st.started > 0 ? Math.round((st.completed / st.started) * 100) : 0;
                const avgSec =
                  st.completed > 0 ? Math.round(st.totalTimeSeconds / st.completed) : null;

                return (
                  <div key={diff} className="stats-tier-card">
                    <div className="stats-tier-header">
                      <strong>
                        {meta.label}・{meta.dessertName}
                      </strong>
                      <span>
                        完成 {st.completed} / {st.started}（{winRate}%）
                      </span>
                    </div>
                    <div className="stats-tier-metrics">
                      <span>
                        最佳：{st.bestTimeSeconds !== null ? formatTime(st.bestTimeSeconds) : '--:--'}
                      </span>
                      <span>
                        平均：{avgSec !== null ? formatTime(avgSec) : '--:--'}
                      </span>
                      <span>零檢查：{st.zeroCheckClears} 次</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
