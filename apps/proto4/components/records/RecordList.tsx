'use client';

import { useState } from 'react';
import { useAppContext } from '@/lib/store';
import { isSystemRecord } from '@/lib/utils';
import { AnyRecord } from '@/lib/types';
import { RecordItem } from './RecordItem';

export function RecordList() {
  const { state } = useAppContext();
  const { records } = state;

  // デフォルトフィルタ: デイリー・睡眠・システムレコードを除外
  const [showDaily, setShowDaily] = useState(false);

  const filtered = records.filter((r) => {
    if (isSystemRecord(r)) return false;
    if (r.tagIds.includes('sleep')) return false;
    if (!showDaily && r.tagIds.includes('daily')) return false;
    return true;
  });

  // ルートレベル: parentId がないまたは親が filtered に含まれない
  const filteredIds = new Set(filtered.map((r) => r.id));
  const topLevel = filtered.filter((r) => !r.parentId || !filteredIds.has(r.parentId));

  // 種別ごとに並び替え：プロジェクト→アクティビティ
  const sorted = [...topLevel].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'project' ? -1 : 1;
    return a.title.localeCompare(b.title, 'ja');
  });

  return (
    <div className="flex-1 overflow-y-auto pb-20">
      {/* フィルタバー */}
      <div className="flex items-center gap-2 px-4 py-3 sticky top-0 z-10" style={{ background: '#ECEFF1' }}>
        <span className="text-xs font-medium" style={{ color: '#9E9E9E' }}>フィルタ:</span>
        <button
          onClick={() => setShowDaily((v) => !v)}
          className="px-3 py-1 rounded-full text-xs font-medium transition-all"
          style={{
            background: showDaily ? '#E8EAF6' : '#fff',
            color: showDaily ? '#5C6BC0' : '#9E9E9E',
            border: showDaily ? '1px solid #C5CAE9' : '1px solid #E0E0E0',
          }}
        >
          デイリーを表示
        </button>
      </div>

      {/* リスト */}
      {sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: '#E8EAF6' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
              <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11z"
                fill="#9FA8DA"/>
            </svg>
          </div>
          <p className="text-sm" style={{ color: '#BDBDBD' }}>レコードがありません</p>
        </div>
      ) : (
        <div className="px-3">
          {sorted.map((record) => (
            <RecordItem key={record.id} record={record} depth={0} />
          ))}
        </div>
      )}
    </div>
  );
}
