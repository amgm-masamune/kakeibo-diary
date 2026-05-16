'use client';

import { useAppContext } from '@/lib/store';
import { buildTimelineTree, findDailyForDate, TimelineItem } from '@/lib/utils';
import { ActivityBlock } from './ActivityBlock';

interface Props {
  dateKey: string;
}

type TimelineEntry =
  | { type: 'hour'; hour: number }
  | { type: 'activity'; item: TimelineItem };

function buildTimelineEntries(items: TimelineItem[]): TimelineEntry[] {
  const entries: TimelineEntry[] = [];
  let lastHour = -1;

  for (const item of items) {
    const h = new Date(item.activity.startTime).getHours();
    if (h !== lastHour) {
      entries.push({ type: 'hour', hour: h });
      lastHour = h;
    }
    entries.push({ type: 'activity', item });
  }

  return entries;
}

export function Timeline({ dateKey }: Props) {
  const { state, dispatch } = useAppContext();
  const daily = findDailyForDate(dateKey, state.records);

  if (!daily) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: '#E8EAF6' }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"
              fill="#9FA8DA"/>
          </svg>
        </div>
        <div className="text-center">
          <p className="text-sm font-medium" style={{ color: '#757575' }}>デイリーアクティビティがありません</p>
          <p className="text-xs mt-1" style={{ color: '#BDBDBD' }}>FABの + から作成できます</p>
        </div>
      </div>
    );
  }

  const tree = buildTimelineTree(daily.id, state.records);

  if (tree.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: '#E8EAF6' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
            <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"
              fill="#9FA8DA"/>
          </svg>
        </div>
        <p className="text-sm" style={{ color: '#BDBDBD' }}>アクティビティがありません</p>
      </div>
    );
  }

  const entries = buildTimelineEntries(tree);

  return (
    <div className="pb-8">
      {entries.map((entry, i) => {
        if (entry.type === 'hour') {
          return (
            <div key={`h-${entry.hour}-${i}`} className="flex items-center gap-3 px-4 py-2">
              <span className="text-xs font-medium w-10 text-right flex-shrink-0" style={{ color: '#BDBDBD' }}>
                {String(entry.hour).padStart(2, '0')}:00
              </span>
              <div className="flex-1 h-px" style={{ background: 'linear-gradient(90deg, #E8EAF6 0%, transparent 100%)' }} />
            </div>
          );
        }

        return (
          <div key={entry.item.activity.id} className="px-4">
            <ActivityBlock item={entry.item} depth={0} />
            {/* 編集モード: 後に追加ボタン */}
            {state.editMode && (
              <button
                className="flex items-center gap-1.5 ml-2 mb-2 py-1.5 px-2 text-xs rounded-lg transition-colors hover:bg-gray-50"
                style={{ color: '#BDBDBD' }}
                onClick={() => dispatch({
                  type: 'OPEN_DRAWER',
                  payload: {
                    mode: 'create',
                    presetDailyId: daily.id,
                  },
                })}
              >
                <span
                  className="w-4 h-4 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                  style={{ background: '#E0E0E0' }}
                >
                  +
                </span>
                ここに追加
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
