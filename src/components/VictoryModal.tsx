import { useEffect, useState } from 'react';
import { DessertIcon } from '../data/dessertIcons.tsx';
import { DIFFICULTY_META, getDessertById } from '../data/desserts.ts';
import type { Difficulty } from '../engine/types.ts';
import type { GameMode } from '../store/gameStore.ts';
import { type UnlockReward, useMetaStore } from '../store/metaStore.ts';
import { formatTime } from '../utils/formatTime.ts';

export interface VictoryModalProps {
  isOpen: boolean;
  mode: GameMode;
  difficulty: Difficulty;
  elapsedSeconds: number;
  usedCheckErrors: boolean;
  reward: UnlockReward | null;
  onPlayAgain: () => void;
  onOpenAlbum: () => void;
  onGoHome: () => void;
  onSharePuzzle?: () => Promise<boolean>;
  onClose: () => void;
}

const CONFETTI_PIECES = [
  { left: '8%', delay: '0s', color: '#FF8FAB' },
  { left: '18%', delay: '0.15s', color: '#A8D5BA' },
  { left: '28%', delay: '0.05s', color: '#9ED8DB' },
  { left: '38%', delay: '0.25s', color: '#F4A261' },
  { left: '50%', delay: '0.1s', color: '#FFE08C' },
  { left: '62%', delay: '0.2s', color: '#FF8FAB' },
  { left: '72%', delay: '0.08s', color: '#A8D5BA' },
  { left: '82%', delay: '0.28s', color: '#9ED8DB' },
  { left: '91%', delay: '0.12s', color: '#F4A261' },
] as const;

export function VictoryModal({
  isOpen,
  mode,
  difficulty,
  elapsedSeconds,
  usedCheckErrors,
  reward,
  onPlayAgain,
  onOpenAlbum,
  onGoHome,
  onSharePuzzle,
  onClose,
}: VictoryModalProps) {
  const album = useMetaStore((s) => s.album);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        setCopiedShare(false);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleDismiss = (): void => {
    setCopiedShare(false);
    onClose();
  };

  const diffMeta = DIFFICULTY_META[difficulty];
  const dessert = reward ? getDessertById(reward.dessertId) : undefined;
  const entry = reward ? album[reward.dessertId] : undefined;

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleDismiss();
      }}
    >
      <div
        className="modal-card victory-modal anim-modal-in"
        role="dialog"
        aria-modal="true"
        aria-label="恭喜過關"
      >
        <div className="confetti-layer" aria-hidden="true">
          {CONFETTI_PIECES.map((piece, idx) => (
            <span
              key={idx}
              className="confetti-piece"
              style={{
                left: piece.left,
                animationDelay: piece.delay,
                backgroundColor: piece.color,
              }}
            />
          ))}
        </div>

        <div className="modal-header">
          <span className="overlay-badge">
            {reward?.isNewUnlock
              ? '解鎖新甜點 ✨'
              : `再次品嚐 ×${entry?.count ?? 1} 🍰`}
          </span>
          <button
            type="button"
            className="top-btn"
            onClick={handleDismiss}
            aria-label="關閉過關彈窗"
          >
            ✕
          </button>
        </div>

        <div className="victory-showcase">
          {dessert && (
            <div className="victory-icon-wrap">
              <DessertIcon dessertId={dessert.id} size={108} />
            </div>
          )}

          <h2 className="victory-title">
            {dessert ? dessert.name : `${diffMeta.dessertName}完成！`}
          </h2>
          {dessert && <p className="dessert-quote">{dessert.quote}</p>}

          <div className="victory-chips">
            <span className="victory-chip">
              {mode === 'daily' ? '每日挑戰' : '自由模式'}・{diffMeta.label}
            </span>
            <span className="victory-chip">用時 {formatTime(elapsedSeconds)}</span>
            {!usedCheckErrors && (
              <span className="victory-chip victory-chip-perfect">零檢查完美通關 ✨</span>
            )}
          </div>
        </div>

        <div className="victory-actions">
          {mode === 'free' && (
            <button type="button" className="btn-primary" onClick={onPlayAgain}>
              再玩一局
            </button>
          )}
          <button type="button" className="btn-secondary" onClick={onOpenAlbum}>
            查看甜點圖鑑
          </button>
          {onSharePuzzle && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                void onSharePuzzle().then((ok) => {
                  if (ok) setCopiedShare(true);
                });
              }}
            >
              {copiedShare ? '已複製連結 ✨' : '🔗 分享這題給親友'}
            </button>
          )}
          <button type="button" className="btn-secondary" onClick={onGoHome}>
            回到首頁
          </button>
        </div>
      </div>
    </div>
  );
}
