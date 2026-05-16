'use client';

import { useAppContext } from '@/lib/store';
import { findDailyForDate } from '@/lib/utils';

export function FAB() {
  const { state, dispatch } = useAppContext();
  const { editMode, selectedDate } = state;
  const daily = findDailyForDate(selectedDate, state.records);

  const handleMain = () => {
    dispatch({ type: 'TOGGLE_EDIT_MODE' });
  };

  const handleNewActivity = () => {
    dispatch({ type: 'TOGGLE_EDIT_MODE' });
    dispatch({
      type: 'OPEN_DRAWER',
      payload: {
        mode: 'create',
        presetDailyId: daily?.id,
      },
    });
  };

  return (
    <>
      {/* オーバーレイ（editMode時に背景を薄暗くする） */}
      {editMode && (
        <div
          className="fixed inset-0 z-40 transition-opacity"
          style={{ background: 'rgba(0,0,0,0.15)' }}
          onClick={() => dispatch({ type: 'TOGGLE_EDIT_MODE' })}
        />
      )}

      {/* FABメニュー */}
      <div className="fixed bottom-20 right-4 z-50 flex flex-col items-end gap-3">
        {editMode && (
          <>
            {/* メニューアイテム */}
            <FabMenuItem
              label="新規作成"
              icon="✏️"
              onClick={handleNewActivity}
            />
            <FabMenuItem
              label="タグから作成"
              icon="🏷"
              onClick={handleNewActivity}
            />
            <FabMenuItem
              label="親レコードから作成"
              icon="📁"
              onClick={handleNewActivity}
            />
          </>
        )}

        {/* メインFABボタン */}
        <button
          onClick={handleMain}
          className="w-14 h-14 rounded-full flex items-center justify-center transition-all active:scale-95"
          style={{
            background: editMode
              ? 'linear-gradient(135deg, #EF5350, #E53935)'
              : 'linear-gradient(135deg, #7986CB, #5C6BC0)',
            boxShadow: editMode
              ? '0 6px 16px rgba(239,83,80,0.45), 0 2px 4px rgba(239,83,80,0.3)'
              : '0 6px 16px rgba(92,107,192,0.45), 0 2px 4px rgba(92,107,192,0.3)',
            transform: editMode ? 'rotate(45deg)' : 'rotate(0deg)',
            transition: 'all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
          aria-label={editMode ? '閉じる' : '新規アクティビティ作成'}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M12 5V19M5 12H19" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
          </svg>
        </button>
      </div>
    </>
  );
}

function FabMenuItem({ label, icon, onClick }: { label: string; icon: string; onClick: () => void }) {
  return (
    <div
      className="flex items-center gap-2 animate-in slide-in-from-bottom-2"
      style={{ animationDuration: '200ms' }}
    >
      <span
        className="text-xs font-medium px-3 py-1.5 rounded-full"
        style={{
          background: 'rgba(255,255,255,0.95)',
          color: '#424242',
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
          backdropFilter: 'blur(8px)',
        }}
      >
        {label}
      </span>
      <button
        onClick={onClick}
        className="w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-95"
        style={{
          background: 'rgba(255,255,255,0.95)',
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
          fontSize: '18px',
        }}
      >
        {icon}
      </button>
    </div>
  );
}
