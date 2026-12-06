import { useEffect, useMemo, useState } from 'react';
import { DIFFICULTY_META } from '../data/desserts.ts';
import { getDailyDifficulty } from '../engine/generator.ts';
import { useGameStore } from '../store/gameStore.ts';
import { computeDailyStreak, getTodayDateKey, useMetaStore } from '../store/metaStore.ts';
import { formatTime } from '../utils/formatTime.ts';

export interface DailyCalendarModalProps {
  onClose: () => void;
  onStartDaily: (dateKey: string) => void;
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'] as const;

function toDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function DailyCalendarModal({ onClose, onStartDaily }: DailyCalendarModalProps) {
  const dailyHistory = useMetaStore((s) => s.dailyHistory);
  const savedDailySummary = useGameStore((s) => s.savedDailySummary);

  const todayKey = getTodayDateKey();
  const [todayYear, todayMonth] = useMemo(() => {
    const parts = todayKey.split('-').map(Number);
    return [parts[0] ?? 2026, (parts[1] ?? 1) - 1] as const;
  }, [todayKey]);

  const [viewYear, setViewYear] = useState<number>(todayYear);
  const [viewMonth, setViewMonth] = useState<number>(todayMonth);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const streak = useMemo(
    () => computeDailyStreak(dailyHistory, todayKey),
    [dailyHistory, todayKey],
  );

  const isCurrentMonth = viewYear === todayYear && viewMonth === todayMonth;

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number; dateKey: string } | null> = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, dateKey: toDateKey(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthCompletedCount = useMemo(() => {
    let count = 0;
    for (const cell of calendarCells) {
      if (cell && dailyHistory[cell.dateKey]) {
        count++;
      }
    }
    return count;
  }, [calendarCells, dailyHistory]);

  const handlePrevMonth = (): void => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = (): void => {
    if (isCurrentMonth) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectedRecord = dailyHistory[selectedDateKey];
  const selectedDifficulty = getDailyDifficulty(selectedDateKey);
  const selectedMeta = DIFFICULTY_META[selectedDifficulty];
  const isSelectedInProgress =
    savedDailySummary?.dateKey === selectedDateKey && savedDailySummary.status !== 'won';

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
        aria-label="每日甜點挑戰"
      >
        <div className="modal-header">
          <h2 className="modal-title">📅 每日甜點挑戰</h2>
          <button
            type="button"
            className="top-btn"
            onClick={onClose}
            aria-label="關閉每日挑戰月曆"
          >
            ✕
          </button>
        </div>

        <div className="streak-strip">
          <div className="streak-chip">
            <span className="streak-label">目前連勝</span>
            <strong className="streak-value">🔥 {streak.current} 天</strong>
          </div>
          <div className="streak-chip">
            <span className="streak-label">最佳連勝</span>
            <strong className="streak-value">🏆 {streak.best} 天</strong>
          </div>
          <div className="streak-chip">
            <span className="streak-label">本月達成</span>
            <strong className="streak-value">🍰 {monthCompletedCount} 天</strong>
          </div>
        </div>

        <div className="calendar-nav">
          <button
            type="button"
            className="top-btn"
            onClick={handlePrevMonth}
            aria-label="上個月"
          >
            ◀
          </button>
          <span className="calendar-month-label">
            {viewYear} 年 {viewMonth + 1} 月
          </span>
          <button
            type="button"
            className="top-btn"
            onClick={handleNextMonth}
            disabled={isCurrentMonth}
            aria-label="下個月"
          >
            ▶
          </button>
        </div>

        <div className="calendar-grid" role="grid" aria-label="每日挑戰月曆">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="calendar-weekday">
              {wd}
            </div>
          ))}

          {calendarCells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="calendar-empty" />;
            }

            const isFuture = cell.dateKey > todayKey;
            const isToday = cell.dateKey === todayKey;
            const isSelected = cell.dateKey === selectedDateKey;
            const record = dailyHistory[cell.dateKey];

            return (
              <button
                key={cell.dateKey}
                type="button"
                disabled={isFuture}
                aria-label={`${cell.dateKey}${record ? ' 已完成' : isToday ? ' 今日' : ''}`}
                aria-pressed={isSelected}
                className={[
                  'calendar-day',
                  isToday ? 'is-today' : '',
                  isSelected ? 'is-selected' : '',
                  record ? (record.isOnTime ? 'is-ontime' : 'is-catchup') : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => setSelectedDateKey(cell.dateKey)}
              >
                <span className="calendar-day-num">{cell.day}</span>
                <span className="calendar-stamp" aria-hidden="true">
                  {record ? (record.isOnTime ? '🍰' : '🧁') : ''}
                </span>
              </button>
            );
          })}
        </div>

        <div className="calendar-detail">
          <div>
            <div className="card-kicker">
              {selectedDateKey}
              {selectedDateKey === todayKey ? '（今日）' : ''}
            </div>
            <div className="card-title">
              {selectedMeta.label}・{selectedMeta.dessertName}
            </div>
            <div className="card-meta">
              {selectedRecord
                ? `${selectedRecord.isOnTime ? '當日準時達成 ✨' : '補打卡完成 🧁'}・最佳 ${formatTime(selectedRecord.timeSeconds)}`
                : isSelectedInProgress
                  ? `進行中（${formatTime(savedDailySummary?.elapsedSeconds ?? 0)}）`
                  : '尚未完成・可隨時挑戰收集印章'}
            </div>
          </div>

          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              onStartDaily(selectedDateKey);
              onClose();
            }}
          >
            {selectedRecord
              ? '再次挑戰'
              : isSelectedInProgress
                ? '繼續挑戰'
                : '開始挑戰'}
          </button>
        </div>
      </div>
    </div>
  );
}
