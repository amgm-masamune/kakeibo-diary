'use client';

import clsx from 'clsx';
import { useApp } from '@/lib/store/store';

export function FAB() {
  const editMode = useApp((s) => s.editMode);
  const toggle = useApp((s) => s.toggleEditMode);

  return (
    <div className="fixed bottom-6 right-1/2 translate-x-[195px] z-30 pointer-events-none">
      {/* 編集モード時の浮き出るメニュー */}
      <div
        className={clsx(
          'pointer-events-auto absolute right-0 bottom-16 flex flex-col gap-2 items-end transition-all',
          editMode ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none',
        )}
      >
        {[
          ['新規作成', '記す'],
          ['親から', '系統'],
          ['タグから', '札'],
          ['種類から', '類'],
        ].map(([label, sub]) => (
          <button
            key={label}
            className="flex items-baseline gap-2 bg-washi-light border border-sumi/15 rounded-sm pl-3 pr-4 py-2 shadow-md hover:bg-washi-deep transition-colors group"
          >
            <span className="font-display text-[1.05rem] text-shu-deep group-hover:text-shu transition-colors">
              {sub}
            </span>
            <span className="font-display text-[0.72rem] tracking-wider2 text-sumi-soft">
              {label}
            </span>
          </button>
        ))}
      </div>

      <button
        onClick={toggle}
        className={clsx(
          'pointer-events-auto fab-button h-14 w-14 rounded-full flex items-center justify-center font-display text-2xl',
          'transition-all duration-300',
          editMode && 'rotate-45',
        )}
        aria-label={editMode ? '閉じる' : '記録を追加'}
      >
        <span className="leading-none -mt-0.5">＋</span>
      </button>
    </div>
  );
}
