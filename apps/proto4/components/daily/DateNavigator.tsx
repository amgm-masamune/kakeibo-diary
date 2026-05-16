'use client';

import { useAppContext } from '@/lib/store';
import {
  getWeekDates, getCalendarDates, parseDate, formatDateKey,
  DAY_NAMES_JA, addDays, addMonths, formatDateLabel, isToday,
} from '@/lib/utils';

export function DateNavigator() {
  const { state, dispatch } = useAppContext();
  const { selectedDate, dateNavMode } = state;

  const isWeek = dateNavMode === 'week';

  return (
    <div
      className="sticky top-0 z-30"
      style={{ background: 'rgba(255,255,255,0.97)', backdropFilter: 'blur(8px)' }}
    >
      {/* ヘッダー行：現在日付 + トグルボタン */}
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => dispatch({ type: 'SET_DATE', payload: addDays(selectedDate, -7) })}
            className="w-8 h-8 flex items-center justify-center rounded-full transition-colors hover:bg-gray-100 active:bg-gray-200"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M15 18L9 12L15 6" stroke="#5C6BC0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <span className="text-base font-semibold" style={{ color: '#3949AB' }}>
            {formatDateLabel(selectedDate)}
          </span>
          <button
            onClick={() => dispatch({ type: 'SET_DATE', payload: addDays(selectedDate, 7) })}
            className="w-8 h-8 flex items-center justify-center rounded-full transition-colors hover:bg-gray-100 active:bg-gray-200"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M9 18L15 12L9 6" stroke="#5C6BC0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
        <button
          onClick={() => dispatch({ type: 'SET_NAV_MODE', payload: isWeek ? 'calendar' : 'week' })}
          className="w-8 h-8 flex items-center justify-center rounded-full transition-colors hover:bg-primary-50 active:bg-primary-50"
          title={isWeek ? 'カレンダー表示' : '1週間表示'}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            {isWeek
              ? <path d="M7 10L12 15L17 10" stroke="#5C6BC0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              : <path d="M7 14L12 9L17 14" stroke="#5C6BC0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            }
          </svg>
        </button>
      </div>

      {isWeek ? (
        <WeekView selectedDate={selectedDate} onSelect={(d) => dispatch({ type: 'SET_DATE', payload: d })} />
      ) : (
        <CalendarView selectedDate={selectedDate} onSelect={(d) => {
          dispatch({ type: 'SET_DATE', payload: d });
          dispatch({ type: 'SET_NAV_MODE', payload: 'week' });
        }} />
      )}

      <div style={{ height: 1, background: 'rgba(0,0,0,0.07)' }} />
    </div>
  );
}

/* ── 1週間ビュー ────────────────────────────── */
function WeekView({ selectedDate, onSelect }: { selectedDate: string; onSelect: (d: string) => void }) {
  const weekDates = getWeekDates(selectedDate);

  return (
    <div className="grid grid-cols-7 px-2 pb-2 gap-0.5">
      {DAY_NAMES_JA.map((_, i) => {
        const dow = ['月', '火', '水', '木', '金', '土', '日'][i];
        return (
          <div key={dow} className="text-center text-xs font-medium py-0.5" style={{ color: i === 5 ? '#1E88E5' : i === 6 ? '#EF5350' : '#9E9E9E' }}>
            {dow}
          </div>
        );
      })}
      {weekDates.map((d, i) => {
        const date = parseDate(d);
        const isSelected = d === selectedDate;
        const todayFlag = isToday(d);
        const isSat = i === 5;
        const isSun = i === 6;

        return (
          <button
            key={d}
            onClick={() => onSelect(d)}
            className="flex flex-col items-center py-1 rounded-lg transition-colors"
            style={{
              background: isSelected ? '#5C6BC0' : todayFlag ? '#E8EAF6' : 'transparent',
            }}
          >
            <span
              className="text-sm font-semibold leading-tight"
              style={{
                color: isSelected ? '#fff' : isSun ? '#EF5350' : isSat ? '#1E88E5' : '#212121',
              }}
            >
              {date.getDate()}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ── カレンダービュー（月表示） ──────────────── */
function CalendarView({ selectedDate, onSelect }: { selectedDate: string; onSelect: (d: string) => void }) {
  const d = parseDate(selectedDate);
  const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const cells = getCalendarDates(yearMonth);
  const month = d.getMonth() + 1;

  const prevMonth = () => {
    const nd = new Date(d.getFullYear(), d.getMonth() - 1, 1);
    onSelect(formatDateKey(nd));
  };
  const nextMonth = () => {
    const nd = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    onSelect(formatDateKey(nd));
  };

  return (
    <div className="px-3 pb-2">
      <div className="flex items-center justify-between mb-2">
        <button onClick={prevMonth} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M15 18L9 12L15 6" stroke="#5C6BC0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <span className="text-sm font-semibold" style={{ color: '#3949AB' }}>
          {d.getFullYear()}年{month}月
        </span>
        <button onClick={nextMonth} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M9 18L15 12L9 6" stroke="#5C6BC0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {['月', '火', '水', '木', '金', '土', '日'].map((dow, i) => (
          <div key={dow} className="text-center text-xs font-medium py-0.5" style={{ color: i === 5 ? '#1E88E5' : i === 6 ? '#EF5350' : '#9E9E9E' }}>
            {dow}
          </div>
        ))}
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} />;
          const cellDate = parseDate(cell);
          const isSelected = cell === selectedDate;
          const todayFlag = isToday(cell);
          const colIdx = idx % 7;

          return (
            <button
              key={cell}
              onClick={() => onSelect(cell)}
              className="flex items-center justify-center h-8 rounded-full text-sm font-medium transition-colors"
              style={{
                background: isSelected ? '#5C6BC0' : todayFlag ? '#E8EAF6' : 'transparent',
                color: isSelected ? '#fff' : colIdx === 5 ? '#1E88E5' : colIdx === 6 ? '#EF5350' : '#212121',
              }}
            >
              {cellDate.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
