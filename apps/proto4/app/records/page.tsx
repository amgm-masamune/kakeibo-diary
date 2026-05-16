'use client';

import { RecordList } from '@/components/records/RecordList';

export default function RecordsPage() {
  return (
    <div className="flex flex-col h-full">
      {/* ヘッダー */}
      <div
        className="flex items-center px-4 pt-4 pb-3 sticky top-0 z-10"
        style={{
          background: 'rgba(236,239,241,0.97)',
          backdropFilter: 'blur(8px)',
          borderBottom: '1px solid rgba(0,0,0,0.06)',
        }}
      >
        <h1 className="text-lg font-bold" style={{ color: '#3949AB' }}>レコード一覧</h1>
      </div>

      <RecordList />
    </div>
  );
}
