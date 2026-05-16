'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnyRecord } from '@/lib/types';
import { useAppContext } from '@/lib/store';
import { getTagById, formatTime, isSystemRecord } from '@/lib/utils';
import { TagBadge } from '@/components/ui/TagBadge';

interface Props {
  record: AnyRecord;
  depth?: number;
}

export function RecordItem({ record, depth = 0 }: Props) {
  const { state } = useAppContext();
  const { records, tags } = state;
  const [expanded, setExpanded] = useState(depth < 1);

  const children = records.filter(
    (r) => r.parentId === record.id && !isSystemRecord(r) && !r.tagIds.includes('daily') && !r.tagIds.includes('sleep')
  );
  const hasChildren = children.length > 0;

  const tagObjs = record.tagIds
    .filter((id) => id !== 'daily' && id !== 'sleep')
    .map((id) => getTagById(id, tags))
    .filter(Boolean) as NonNullable<ReturnType<typeof getTagById>>[];

  const timeInfo = record.kind === 'activity'
    ? `${formatTime(record.startTime)}${record.endTime ? ` → ${formatTime(record.endTime)}` : ' →'}`
    : null;

  const kindLabel = record.kind === 'project' ? 'プロ' : 'アク';
  const kindColor = record.kind === 'project' ? '#E65100' : '#3949AB';
  const kindBg = record.kind === 'project' ? '#FFF3E0' : '#E8EAF6';

  return (
    <div>
      <div
        className="flex items-center gap-2 py-2 px-3 rounded-xl transition-colors hover:bg-gray-50 active:bg-gray-100"
        style={{ marginLeft: depth * 16 }}
      >
        {/* 展開ボタン */}
        <button
          className="w-6 h-6 flex items-center justify-center rounded flex-shrink-0"
          onClick={() => hasChildren && setExpanded((v) => !v)}
          style={{ visibility: hasChildren ? 'visible' : 'hidden' }}
        >
          <svg
            width="12" height="12" viewBox="0 0 24 24" fill="none"
            style={{ transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.15s' }}
          >
            <path d="M9 18L15 12L9 6" stroke="#9E9E9E" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        {/* メイン内容 */}
        <Link
          href={`/records/${record.id}`}
          className="flex-1 min-w-0 flex items-center gap-2"
        >
          <span
            className="text-xs font-semibold px-1.5 py-0.5 rounded flex-shrink-0"
            style={{ background: kindBg, color: kindColor }}
          >
            {kindLabel}
          </span>
          <span
            className="text-sm font-medium truncate"
            style={{ color: record.isMain ? '#212121' : '#9E9E9E' }}
          >
            {record.title}
          </span>
          {tagObjs.map((tag) => <TagBadge key={tag.id} tag={tag} small />)}
        </Link>

        {timeInfo && (
          <span className="text-xs flex-shrink-0" style={{ color: '#BDBDBD' }}>
            {timeInfo}
          </span>
        )}
      </div>

      {/* 子アイテム */}
      {expanded && hasChildren && (
        <div className="border-l" style={{ borderColor: '#E8EAF6', marginLeft: depth * 16 + 20 }}>
          {children.map((child) => (
            <RecordItem key={child.id} record={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
