'use client';

import { useAppContext } from '@/lib/store';
import { findDailyForDate, formatTime } from '@/lib/utils';

interface Props {
  dateKey: string;
}

export function DailyHeader({ dateKey }: Props) {
  const { state, dispatch } = useAppContext();
  const daily = findDailyForDate(dateKey, state.records);

  if (!daily) {
    return (
      <div className="mx-4 my-2 px-4 py-3 rounded-xl border-2 border-dashed flex items-center gap-3" style={{ borderColor: '#C5CAE9' }}>
        <div className="w-2 h-2 rounded-full" style={{ background: '#9FA8DA' }} />
        <span className="text-sm" style={{ color: '#9FA8DA' }}>デイリーアクティビティ未作成</span>
      </div>
    );
  }

  const startLabel = formatTime(daily.startTime);
  const endLabel = daily.endTime ? formatTime(daily.endTime) : '継続中…';

  return (
    <button
      className="w-full mx-0 text-left transition-opacity active:opacity-70"
      onClick={() => dispatch({ type: 'OPEN_DRAWER', payload: { mode: 'view', recordId: daily.id } })}
    >
      <div
        className="mx-4 my-2 px-4 py-3 rounded-xl flex items-center gap-3"
        style={{
          background: 'linear-gradient(135deg, #E8EAF6 0%, #EDE7F6 100%)',
          border: '1px solid #C5CAE9',
        }}
      >
        <div
          className="flex-shrink-0 w-2.5 h-2.5 rounded-full"
          style={{ background: '#5C6BC0', boxShadow: '0 0 0 3px #C5CAE9' }}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="text-xs font-bold px-1.5 py-0.5 rounded"
              style={{ background: '#5C6BC0', color: '#fff' }}
            >
              デイリー
            </span>
            <span className="text-sm font-semibold truncate" style={{ color: '#3949AB' }}>
              {daily.title}
            </span>
          </div>
          <div className="flex items-center gap-1 mt-0.5">
            <span className="text-xs" style={{ color: '#7986CB' }}>
              {startLabel}
            </span>
            <span className="text-xs" style={{ color: '#9FA8DA' }}>→</span>
            <span
              className="text-xs"
              style={{ color: daily.endTime ? '#7986CB' : '#EF5350' }}
            >
              {endLabel}
            </span>
          </div>
        </div>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="flex-shrink-0">
          <path d="M9 18L15 12L9 6" stroke="#9FA8DA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
    </button>
  );
}
