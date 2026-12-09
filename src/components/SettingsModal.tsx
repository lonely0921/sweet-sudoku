import { useEffect, useState } from 'react';
import { isWakeLockSupported } from '../hooks/useWakeLock.ts';
import { useGameStore } from '../store/gameStore.ts';
import {
  type DigitSize,
  type ThemeMode,
  useSettingsStore,
} from '../store/settingsStore.ts';

export interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  showRestartOption: boolean;
  onSharePuzzle?: () => Promise<boolean>;
}

const THEME_OPTIONS: ReadonlyArray<{ mode: ThemeMode; label: string }> = [
  { mode: 'system', label: '跟隨系統' },
  { mode: 'light', label: '奶油草莓' },
  { mode: 'dark', label: '夜間可可' },
];

const DIGIT_SIZE_OPTIONS: ReadonlyArray<{ size: DigitSize; label: string }> = [
  { size: 'small', label: '小' },
  { size: 'medium', label: '中' },
  { size: 'large', label: '大' },
];

export function SettingsModal({
  isOpen,
  onClose,
  showRestartOption,
  onSharePuzzle,
}: SettingsModalProps) {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const digitSize = useSettingsStore((s) => s.digitSize);
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const showRemainingCount = useSettingsStore((s) => s.showRemainingCount);
  const highlightSameNumber = useSettingsStore((s) => s.highlightSameNumber);
  const autoPauseOnHidden = useSettingsStore((s) => s.autoPauseOnHidden);
  const keepScreenAwake = useSettingsStore((s) => s.keepScreenAwake);
  const autoFinishPrompt = useSettingsStore((s) => s.autoFinishPrompt);

  const setThemeMode = useSettingsStore((s) => s.setThemeMode);
  const setDigitSize = useSettingsStore((s) => s.setDigitSize);
  const toggleSound = useSettingsStore((s) => s.toggleSound);
  const toggleRemainingCount = useSettingsStore((s) => s.toggleRemainingCount);
  const toggleHighlightSameNumber = useSettingsStore((s) => s.toggleHighlightSameNumber);
  const toggleAutoPause = useSettingsStore((s) => s.toggleAutoPause);
  const toggleKeepScreenAwake = useSettingsStore((s) => s.toggleKeepScreenAwake);
  const toggleAutoFinishPrompt = useSettingsStore((s) => s.toggleAutoFinishPrompt);

  const restartCurrentGame = useGameStore((s) => s.restartCurrentGame);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const wakeLockSupported = isWakeLockSupported();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        setConfirmRestart(false);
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

  const handleClose = (): void => {
    setConfirmRestart(false);
    setCopiedShare(false);
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className="modal-card anim-modal-in"
        role="dialog"
        aria-modal="true"
        aria-label="遊戲設定"
      >
        <div className="modal-header">
          <h2 className="modal-title">設定</h2>
          <button
            type="button"
            className="top-btn"
            onClick={handleClose}
            aria-label="關閉設定"
          >
            ✕
          </button>
        </div>

        <div>
          <div className="section-heading">外觀主題</div>
          <div className="theme-segmented" role="group" aria-label="外觀主題選擇">
            {THEME_OPTIONS.map((opt) => (
              <button
                key={opt.mode}
                type="button"
                className={`theme-option ${themeMode === opt.mode ? 'is-active' : ''}`}
                aria-pressed={themeMode === opt.mode}
                onClick={() => setThemeMode(opt.mode)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="section-heading">九宮格數字大小</div>
          <div className="theme-segmented" role="group" aria-label="九宮格數字大小選擇">
            {DIGIT_SIZE_OPTIONS.map((opt) => (
              <button
                key={opt.size}
                type="button"
                className={`theme-option ${digitSize === opt.size ? 'is-active' : ''}`}
                aria-pressed={digitSize === opt.size}
                onClick={() => setDigitSize(opt.size)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="setting-row">
            <div>
              <div className="setting-title">音效回饋</div>
              <div className="setting-desc">填數與過關時的甜點輕音樂</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={soundEnabled}
              aria-label="音效回饋"
              className={`toggle-switch ${soundEnabled ? 'is-on' : ''}`}
              onClick={toggleSound}
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-title">顯示數字剩餘數</div>
              <div className="setting-desc">僅依盤面已填數量統計，不洩漏解答</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showRemainingCount}
              aria-label="顯示數字剩餘數"
              className={`toggle-switch ${showRemainingCount ? 'is-on' : ''}`}
              onClick={toggleRemainingCount}
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-title">同數字高亮</div>
              <div className="setting-desc">選取格或鎖定數字時標示相同數字與筆記</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={highlightSameNumber}
              aria-label="同數字高亮"
              className={`toggle-switch ${highlightSameNumber ? 'is-on' : ''}`}
              onClick={toggleHighlightSameNumber}
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-title">切換分頁自動暫停</div>
              <div className="setting-desc">離開畫面時自動暫停計時與遮蔽棋盤</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoPauseOnHidden}
              aria-label="切換分頁自動暫停"
              className={`toggle-switch ${autoPauseOnHidden ? 'is-on' : ''}`}
              onClick={toggleAutoPause}
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-title">尾盤一鍵收尾提示</div>
              <div className="setting-desc">剩餘空格皆為唯一餘數時顯示快捷鈕（不劇透解答）</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoFinishPrompt}
              aria-label="尾盤一鍵收尾提示"
              className={`toggle-switch ${autoFinishPrompt ? 'is-on' : ''}`}
              onClick={toggleAutoFinishPrompt}
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-title">對局保持螢幕常亮</div>
              <div className="setting-desc">
                {wakeLockSupported
                  ? '思考困難題時防止手機自動鎖屏'
                  : '目前瀏覽器不支援螢幕常亮 API'}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={keepScreenAwake}
              aria-label="對局保持螢幕常亮"
              className={`toggle-switch ${keepScreenAwake ? 'is-on' : ''}`}
              onClick={toggleKeepScreenAwake}
            >
              <span className="toggle-knob" />
            </button>
          </div>
        </div>

        {showRestartOption && onSharePuzzle && (
          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%' }}
            onClick={() => {
              void onSharePuzzle().then((ok) => {
                if (ok) setCopiedShare(true);
              });
            }}
          >
            {copiedShare ? '已複製挑戰連結 ✨' : '🔗 分享此題挑戰連結'}
          </button>
        )}

        {showRestartOption && (
          <div>
            {confirmRestart ? (
              <div className="confirm-banner">
                <span>確定要清空目前填寫與計時、重新開始本局嗎？</span>
                <div className="confirm-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setConfirmRestart(false)}
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      restartCurrentGame();
                      setConfirmRestart(false);
                      onClose();
                    }}
                  >
                    確定重開
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="btn-secondary"
                style={{ width: '100%' }}
                onClick={() => setConfirmRestart(true)}
              >
                重新開始本局
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
