'use client';

import { useAppContext } from '@/lib/store';
import { TimelineItem, getTagById, formatTime } from '@/lib/utils';
import { TagBadge } from '@/components/ui/TagBadge';

interface Props {
  item: TimelineItem;
  depth?: number;
}

export function ActivityBlock({ item, depth = 0 }: Props) {
  const { state, dispatch } = useAppContext();
  const { activity, children } = item;
  const { editMode } = state;

  const tags = activity.tagIds
    .map((id) => getTagById(id, state.tags))
    .filter(Boolean) as NonNullable<ReturnType<typeof getTagById>>[];

  const timeLabel = `${formatTime(activity.startTime)}${activity.endTime ? ` → ${formatTime(activity.endTime)}` : ' →'}`;

  const handleClick = () => {
    dispatch({ type: 'OPEN_DRAWER', payload: { mode: 'view', recordId: activity.id } });
  };

  if (depth === 0) {
    return (
      <div className={`mb-2 ${!activity.isMain ? 'opacity-60' : ''}`}>
        {/* メインカード */}
        <button
          className="w-full text-left rounded-xl p-3 transition-all active:scale-[0.99]"
          style={{
            background: '#fff',
            boxShadow: '0 1px 4px rgba(0,0,0,0.1), 0 1px 2px rgba(0,0,0,0.08)',
          }}
          onClick={handleClick}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-1.5">
                  {tags.map((tag) => (
                    <TagBadge key={tag.id} tag={tag} small />
                  ))}
                </div>
              )}
              <span className="text-sm font-semibold leading-snug" style={{ color: '#212121' }}>
                {activity.title}
              </span>
            </div>
            <span className="text-xs flex-shrink-0 mt-0.5" style={{ color: '#9E9E9E' }}>
              {timeLabel}
            </span>
          </div>
        </button>

        {/* 子アクティビティ */}
        {children.length > 0 && (
          <div className="ml-4 mt-1 pl-3 border-l-2" style={{ borderColor: '#C5CAE9' }}>
            {children.map((child) => (
              <ActivityBlock key={child.activity.id} item={child} depth={depth + 1} />
            ))}
          </div>
        )}

        {/* 編集モード: 子追加ボタン */}
        {editMode && (
          <div className="ml-4 mt-1 pl-3 border-l-2 border-dashed" style={{ borderColor: '#C5CAE9' }}>
            <button
              className="flex items-center gap-1.5 py-1.5 px-2 text-xs rounded-lg transition-colors hover:bg-primary-50"
              style={{ color: '#9FA8DA' }}
              onClick={() => dispatch({
                type: 'OPEN_DRAWER',
                payload: {
                  mode: 'create',
                  presetParentId: activity.id,
                  presetDailyId: activity.dailyActivityId,
                },
              })}
            >
              <span className="w-4 h-4 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: '#C5CAE9' }}>+</span>
              子アクティビティを追加
            </button>
          </div>
        )}
      </div>
    );
  }

  // 子アクティビティ表示（depth > 0）
  return (
    <div className={`mb-1.5 ${!activity.isMain ? 'opacity-60' : ''}`}>
      <button
        className="w-full text-left rounded-lg p-2.5 transition-all active:scale-[0.99]"
        style={{ background: '#F8F9FF' }}
        onClick={handleClick}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 min-w-0 flex items-center gap-1.5">
            {tags.map((tag) => (
              <TagBadge key={tag.id} tag={tag} small />
            ))}
            <span className="text-xs font-medium leading-snug truncate" style={{ color: '#424242' }}>
              {activity.title}
            </span>
          </div>
          <span className="text-xs flex-shrink-0" style={{ color: '#BDBDBD' }}>
            {timeLabel}
          </span>
        </div>
      </button>

      {children.length > 0 && (
        <div className="ml-3 mt-1 pl-3 border-l-2" style={{ borderColor: '#E8EAF6' }}>
          {children.map((child) => (
            <ActivityBlock key={child.activity.id} item={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
