'use client';

import { use } from 'react';
import Link from 'next/link';
import { useAppContext } from '@/lib/store';
import { getTagById, formatTime, buildTimelineTree } from '@/lib/utils';
import { AnyRecord, ActivityRecord } from '@/lib/types';
import { TagBadge } from '@/components/ui/TagBadge';

interface Props {
  params: Promise<{ id: string }>;
}

export default function RecordDetailPage({ params }: Props) {
  const { id } = use(params);
  const { state, dispatch } = useAppContext();
  const { records, tags } = state;

  const record = records.find((r) => r.id === id);

  if (!record) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <p className="text-sm" style={{ color: '#9E9E9E' }}>レコードが見つかりません</p>
        <Link href="/records" className="text-sm font-medium" style={{ color: '#5C6BC0' }}>
          レコード一覧に戻る
        </Link>
      </div>
    );
  }

  const tagObjs = record.tagIds.map((id) => getTagById(id, tags)).filter(Boolean) as NonNullable<ReturnType<typeof getTagById>>[];
  const parent = record.parentId ? records.find((r) => r.id === record.parentId) : undefined;
  const children = records.filter((r) => r.parentId === record.id);

  const kindLabel = record.kind === 'project' ? 'プロジェクト' : 'アクティビティ';
  const kindColor = record.kind === 'project' ? '#E65100' : '#3949AB';
  const kindBg = record.kind === 'project' ? '#FFF3E0' : '#E8EAF6';

  return (
    <div className="flex flex-col h-full">
      {/* ヘッダー */}
      <div
        className="flex items-center gap-2 px-4 pt-4 pb-3 sticky top-0 z-10"
        style={{
          background: 'rgba(236,239,241,0.97)',
          backdropFilter: 'blur(8px)',
          borderBottom: '1px solid rgba(0,0,0,0.06)',
        }}
      >
        <Link
          href="/records"
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 flex-shrink-0"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M15 18L9 12L15 6" stroke="#5C6BC0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </Link>
        <h1 className="text-base font-bold truncate" style={{ color: '#3949AB' }}>レコード詳細</h1>
        <button
          className="ml-auto w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
          onClick={() => dispatch({ type: 'OPEN_DRAWER', payload: { mode: 'edit', recordId: record.id } })}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
            <path d="M3 17.25V21H6.75L17.81 9.94L14.06 6.19L3 17.25ZM20.71 7.04C21.1 6.65 21.1 6.02 20.71 5.63L18.37 3.29C17.98 2.9 17.35 2.9 16.96 3.29L15.13 5.12L18.88 8.87L20.71 7.04Z"
              fill="#5C6BC0"/>
          </svg>
        </button>
      </div>

      <div className="overflow-y-auto flex-1 pb-20">
        {/* 基本情報 */}
        <div className="mx-4 mt-4 p-4 rounded-2xl" style={{ background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,0.1)' }}>
          <div className="flex flex-wrap gap-1.5 mb-3">
            <span className="text-xs font-bold px-2 py-0.5 rounded" style={{ background: kindBg, color: kindColor }}>
              {kindLabel}
            </span>
            {tagObjs.map((tag) => <TagBadge key={tag.id} tag={tag} small />)}
          </div>
          <h2 className="text-xl font-bold leading-snug mb-3" style={{ color: '#212121' }}>
            {record.title}
          </h2>

          {/* 時刻情報 */}
          {record.kind === 'activity' && (
            <div className="space-y-2 mb-3">
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium w-12" style={{ color: '#9E9E9E' }}>開始</span>
                <span className="text-sm font-semibold" style={{ color: '#424242' }}>
                  {formatTime(record.startTime)}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium w-12" style={{ color: '#9E9E9E' }}>終了</span>
                <span className="text-sm font-semibold" style={{ color: record.endTime ? '#424242' : '#EF5350' }}>
                  {record.endTime ? formatTime(record.endTime) : '継続中…'}
                </span>
              </div>
            </div>
          )}

          {/* 親レコード */}
          {parent && (
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium w-12" style={{ color: '#9E9E9E' }}>親</span>
              <Link
                href={`/records/${parent.id}`}
                className="text-sm font-medium truncate"
                style={{ color: '#5C6BC0' }}
              >
                {parent.title}
              </Link>
            </div>
          )}

          {/* 本文 */}
          {record.body && (
            <div
              className="mt-3 p-3 rounded-xl text-sm leading-relaxed"
              style={{ background: '#FAFAFA', color: '#616161', borderLeft: '3px solid #E8EAF6' }}
            >
              {record.body}
            </div>
          )}
        </div>

        {/* 子レコード */}
        {children.length > 0 && (
          <div className="mx-4 mt-4">
            <h3 className="text-xs font-bold mb-2 px-1" style={{ color: '#9E9E9E' }}>
              サブレコード ({children.length})
            </h3>
            <div className="rounded-2xl overflow-hidden" style={{ background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,0.1)' }}>
              {children.map((child, i) => (
                <ChildRow key={child.id} record={child} isLast={i === children.length - 1} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ChildRow({ record, isLast }: { record: AnyRecord; isLast: boolean }) {
  const { state } = useAppContext();
  const tagObjs = record.tagIds
    .map((id) => getTagById(id, state.tags))
    .filter(Boolean) as NonNullable<ReturnType<typeof getTagById>>[];

  const timeInfo = record.kind === 'activity'
    ? `${formatTime(record.startTime)}${record.endTime ? `→${formatTime(record.endTime)}` : ''}`
    : null;

  return (
    <Link
      href={`/records/${record.id}`}
      className={`flex items-center gap-2 px-4 py-3 transition-colors hover:bg-gray-50 ${!isLast ? 'border-b' : ''}`}
      style={{ borderColor: '#F5F5F5' }}
    >
      <span
        className="text-xs font-semibold px-1.5 py-0.5 rounded flex-shrink-0"
        style={{
          background: record.kind === 'project' ? '#FFF3E0' : '#E8EAF6',
          color: record.kind === 'project' ? '#E65100' : '#3949AB',
        }}
      >
        {record.kind === 'project' ? 'プロ' : 'アク'}
      </span>
      <span className="text-sm font-medium flex-1 min-w-0 truncate" style={{ color: '#212121' }}>
        {record.title}
      </span>
      {tagObjs.slice(0, 2).map((tag) => <TagBadge key={tag.id} tag={tag} small />)}
      {timeInfo && (
        <span className="text-xs flex-shrink-0" style={{ color: '#BDBDBD' }}>{timeInfo}</span>
      )}
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="flex-shrink-0">
        <path d="M9 18L15 12L9 6" stroke="#BDBDBD" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </Link>
  );
}
