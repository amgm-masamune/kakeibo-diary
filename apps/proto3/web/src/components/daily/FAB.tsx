import * as React from "react";

interface Props {
  editMode: boolean;
  onToggle: () => void;
  onNew: () => void;
  onFromParent: () => void;
  onFromTag: () => void;
}

export const FAB: React.FC<Props> = ({
  editMode,
  onToggle,
  onNew,
  onFromParent,
  onFromTag,
}) => (
  <div className="pointer-events-none fixed bottom-20 left-1/2 z-20 mx-auto w-full max-w-md -translate-x-1/2">
    <div className="relative h-0 w-full">
      {editMode && (
        <div className="pointer-events-auto absolute bottom-16 right-4 flex flex-col items-end gap-2">
          <button
            onClick={onNew}
            className="rounded-full bg-white px-3 py-1 text-xs shadow ring-1 ring-slate-200 hover:bg-slate-100"
          >
            新規作成
          </button>
          <button
            onClick={onFromParent}
            className="rounded-full bg-white px-3 py-1 text-xs shadow ring-1 ring-slate-200 hover:bg-slate-100"
          >
            親レコードから作成
          </button>
          <button
            onClick={onFromTag}
            className="rounded-full bg-white px-3 py-1 text-xs shadow ring-1 ring-slate-200 hover:bg-slate-100"
          >
            タグから作成
          </button>
        </div>
      )}
      <button
        onClick={onToggle}
        className="pointer-events-auto absolute bottom-2 right-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-900 text-2xl text-white shadow-lg hover:bg-slate-800"
        aria-label={editMode ? "編集モードを閉じる" : "編集モード"}
      >
        {editMode ? "×" : "+"}
      </button>
    </div>
  </div>
);
