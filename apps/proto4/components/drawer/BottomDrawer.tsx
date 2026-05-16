'use client';

import { useState, useEffect } from 'react';
import { useAppContext } from '@/lib/store';
import { ActivityRecord, ProjectRecord, AnyRecord } from '@/lib/types';
import { getTagById, formatTime, generateId, findDailyForDate } from '@/lib/utils';
import { TagBadge } from '@/components/ui/TagBadge';

export function BottomDrawer() {
  const { state, dispatch } = useAppContext();
  const { drawer, records, tags } = state;

  const record = drawer.recordId ? records.find((r) => r.id === drawer.recordId) : undefined;

  const close = () => dispatch({ type: 'CLOSE_DRAWER' });

  return (
    <>
      {/* Backdrop */}
      {drawer.isOpen && (
        <div
          className="fixed inset-0 z-40 transition-opacity duration-300"
          style={{ background: 'rgba(0,0,0,0.3)' }}
          onClick={close}
        />
      )}

      {/* Drawer */}
      <div
        className="fixed bottom-0 left-0 right-0 z-50 rounded-t-2xl transition-transform duration-300 ease-out"
        style={{
          background: '#fff',
          boxShadow: '0 -4px 24px rgba(0,0,0,0.15), 0 -1px 4px rgba(0,0,0,0.06)',
          transform: drawer.isOpen ? 'translateY(0)' : 'translateY(100%)',
          maxWidth: 480,
          margin: '0 auto',
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* ハンドル */}
        <div className="flex justify-center pt-2.5 pb-1 flex-shrink-0">
          <div className="w-10 h-1 rounded-full" style={{ background: '#E0E0E0' }} />
        </div>

        {/* コンテンツ */}
        <div className="overflow-y-auto flex-1">
          {drawer.mode === 'view' && record && (
            <ViewMode record={record} />
          )}
          {drawer.mode === 'edit' && record && (
            <EditMode record={record} />
          )}
          {drawer.mode === 'create' && (
            <CreateMode presetDailyId={drawer.presetDailyId} presetParentId={drawer.presetParentId} />
          )}
        </div>
      </div>
    </>
  );
}

/* ── 確認モード ──────────────────────────────── */
function ViewMode({ record }: { record: AnyRecord }) {
  const { state, dispatch } = useAppContext();
  const { tags, records } = state;

  const tagObjs = record.tagIds.map((id) => getTagById(id, tags)).filter(Boolean) as NonNullable<ReturnType<typeof getTagById>>[];
  const parent = record.parentId ? records.find((r) => r.id === record.parentId) : undefined;

  const openEdit = () => dispatch({ type: 'OPEN_DRAWER', payload: { mode: 'edit', recordId: record.id } });

  return (
    <div className="px-5 pb-6">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex-1">
          <div className="flex flex-wrap gap-1.5 mb-2">
            <span
              className="text-xs font-semibold px-2 py-0.5 rounded"
              style={{ background: record.kind === 'project' ? '#FFF3E0' : '#E8EAF6', color: record.kind === 'project' ? '#E65100' : '#3949AB' }}
            >
              {record.kind === 'project' ? 'プロジェクト' : 'アクティビティ'}
            </span>
            {tagObjs.map((tag) => <TagBadge key={tag.id} tag={tag} small />)}
          </div>
          <h2 className="text-lg font-bold leading-snug" style={{ color: '#212121' }}>
            {record.title}
          </h2>
        </div>
        <button
          onClick={openEdit}
          className="flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:bg-gray-100"
          aria-label="編集"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M3 17.25V21H6.75L17.81 9.94L14.06 6.19L3 17.25ZM20.71 7.04C21.1 6.65 21.1 6.02 20.71 5.63L18.37 3.29C17.98 2.9 17.35 2.9 16.96 3.29L15.13 5.12L18.88 8.87L20.71 7.04Z"
              fill="#5C6BC0"/>
          </svg>
        </button>
      </div>

      {record.kind === 'activity' && (
        <div className="space-y-3">
          <InfoRow label="開始">
            <span className="text-sm font-medium" style={{ color: '#212121' }}>
              {formatTime(record.startTime)}
            </span>
          </InfoRow>
          <InfoRow label="終了">
            <span className="text-sm font-medium" style={{ color: record.endTime ? '#212121' : '#EF5350' }}>
              {record.endTime ? formatTime(record.endTime) : '継続中…'}
            </span>
          </InfoRow>
        </div>
      )}

      {parent && (
        <div className="mt-3">
          <InfoRow label="親">
            <button
              className="text-sm font-medium truncate max-w-[200px] text-left"
              style={{ color: '#5C6BC0' }}
              onClick={() => dispatch({ type: 'OPEN_DRAWER', payload: { mode: 'view', recordId: parent.id } })}
            >
              {parent.title}
            </button>
          </InfoRow>
        </div>
      )}

      {record.body && (
        <div
          className="mt-4 p-3 rounded-xl text-sm leading-relaxed"
          style={{ background: '#FAFAFA', color: '#616161', borderLeft: '3px solid #E8EAF6' }}
        >
          {record.body}
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs font-medium w-10 flex-shrink-0" style={{ color: '#9E9E9E' }}>{label}</span>
      {children}
    </div>
  );
}

/* ── 編集モード ──────────────────────────────── */
function EditMode({ record }: { record: AnyRecord }) {
  const { state, dispatch } = useAppContext();
  const { tags, records, selectedDate } = state;

  const [title, setTitle] = useState(record.title);
  const [body, setBody] = useState(record.body ?? '');
  const [tagIds, setTagIds] = useState<string[]>(record.tagIds);
  const [startTime, setStartTime] = useState(
    record.kind === 'activity' ? record.startTime.slice(11, 16) : ''
  );
  const [endTime, setEndTime] = useState(
    record.kind === 'activity' && record.endTime ? record.endTime.slice(11, 16) : ''
  );

  const isDirty = title !== record.title || body !== (record.body ?? '') ||
    JSON.stringify(tagIds) !== JSON.stringify(record.tagIds) ||
    (record.kind === 'activity' && (startTime !== record.startTime.slice(11, 16) || endTime !== (record.endTime?.slice(11, 16) ?? '')));

  const selectableTags = tags.filter((t) => t.id !== 'daily');

  const toggleTag = (id: string) => {
    setTagIds((prev) => prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]);
  };

  const handleSave = () => {
    if (!title.trim()) return;

    let updated: AnyRecord;
    if (record.kind === 'activity') {
      const datePrefix = record.startTime.slice(0, 11);
      updated = {
        ...record,
        title: title.trim(),
        body: body || undefined,
        tagIds,
        startTime: `${datePrefix}${startTime}:00`,
        endTime: endTime ? `${datePrefix}${endTime}:00` : undefined,
      };
    } else {
      updated = { ...record, title: title.trim(), body: body || undefined, tagIds };
    }
    dispatch({ type: 'UPDATE_RECORD', payload: updated });
  };

  const handleCancel = () => {
    if (isDirty && !confirm('変更を破棄しますか？')) return;
    dispatch({ type: 'OPEN_DRAWER', payload: { mode: 'view', recordId: record.id } });
  };

  return (
    <FormContent
      title={title} setTitle={setTitle}
      body={body} setBody={setBody}
      tagIds={tagIds} toggleTag={toggleTag}
      startTime={startTime} setStartTime={setStartTime}
      endTime={endTime} setEndTime={setEndTime}
      isActivity={record.kind === 'activity'}
      selectableTags={selectableTags}
      onSave={handleSave}
      onCancel={handleCancel}
      saveLabel="保存"
      titleRequired
    />
  );
}

/* ── 新規作成モード ───────────────────────────── */
function CreateMode({ presetDailyId, presetParentId }: { presetDailyId?: string; presetParentId?: string }) {
  const { state, dispatch } = useAppContext();
  const { tags, selectedDate } = state;

  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const nowStr = `${hh}:${mm}`;

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [startTime, setStartTime] = useState(nowStr);
  const [endTime, setEndTime] = useState('');

  const selectableTags = tags.filter((t) => t.id !== 'daily');

  const toggleTag = (id: string) => {
    setTagIds((prev) => prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]);
  };

  const handleCreate = () => {
    if (!title.trim()) return;

    const datePrefix = `${selectedDate}T`;
    const newRecord: ActivityRecord = {
      id: generateId(),
      kind: 'activity',
      title: title.trim(),
      body: body || undefined,
      tagIds,
      isMain: true,
      startTime: `${datePrefix}${startTime}:00`,
      endTime: endTime ? `${datePrefix}${endTime}:00` : undefined,
      dailyActivityId: presetDailyId,
      parentId: presetParentId,
    };

    dispatch({ type: 'CREATE_RECORD', payload: newRecord });
    dispatch({ type: 'CLOSE_DRAWER' });
  };

  const handleCancel = () => {
    if ((title || body) && !confirm('入力内容を破棄しますか？')) return;
    dispatch({ type: 'CLOSE_DRAWER' });
  };

  return (
    <FormContent
      title={title} setTitle={setTitle}
      body={body} setBody={setBody}
      tagIds={tagIds} toggleTag={toggleTag}
      startTime={startTime} setStartTime={setStartTime}
      endTime={endTime} setEndTime={setEndTime}
      isActivity
      selectableTags={selectableTags}
      onSave={handleCreate}
      onCancel={handleCancel}
      saveLabel="作成"
      titleRequired
    />
  );
}

/* ── 共通フォーム ─────────────────────────────── */
interface FormContentProps {
  title: string; setTitle: (v: string) => void;
  body: string; setBody: (v: string) => void;
  tagIds: string[]; toggleTag: (id: string) => void;
  startTime: string; setStartTime: (v: string) => void;
  endTime: string; setEndTime: (v: string) => void;
  isActivity: boolean;
  selectableTags: ReturnType<typeof getTagById>[];
  onSave: () => void;
  onCancel: () => void;
  saveLabel: string;
  titleRequired?: boolean;
}

function FormContent({
  title, setTitle, body, setBody, tagIds, toggleTag,
  startTime, setStartTime, endTime, setEndTime,
  isActivity, selectableTags, onSave, onCancel, saveLabel, titleRequired,
}: FormContentProps) {
  const canSave = !titleRequired || title.trim().length > 0;

  return (
    <div className="px-5 pb-6 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold" style={{ color: '#212121' }}>
          {saveLabel === '作成' ? '新規アクティビティ' : '編集'}
        </h3>
        <button
          onClick={onCancel}
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M18 6L6 18M6 6L18 18" stroke="#9E9E9E" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </button>
      </div>

      {/* タイトル */}
      <div>
        <label className="text-xs font-medium block mb-1" style={{ color: '#9E9E9E' }}>タイトル *</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="アクティビティのタイトル"
          className="w-full px-3 py-2.5 rounded-xl text-sm outline-none transition-all"
          style={{
            background: '#F5F5F5',
            border: '1.5px solid transparent',
            color: '#212121',
          }}
          onFocus={(e) => (e.target.style.borderColor = '#5C6BC0')}
          onBlur={(e) => (e.target.style.borderColor = 'transparent')}
          autoFocus
        />
      </div>

      {/* タグ */}
      <div>
        <label className="text-xs font-medium block mb-2" style={{ color: '#9E9E9E' }}>タグ</label>
        <div className="flex flex-wrap gap-2">
          {selectableTags.filter(Boolean).map((tag) => {
            if (!tag) return null;
            const selected = tagIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                onClick={() => toggleTag(tag.id)}
                className="px-3 py-1 rounded-full text-xs font-medium transition-all"
                style={{
                  background: selected ? tag.bgColor : '#F5F5F5',
                  color: selected ? tag.color : '#9E9E9E',
                  border: selected ? `1.5px solid ${tag.color}60` : '1.5px solid transparent',
                }}
              >
                {tag.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* 時刻（アクティビティのみ） */}
      {isActivity && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium block mb-1" style={{ color: '#9E9E9E' }}>開始時刻</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
              style={{ background: '#F5F5F5', border: '1.5px solid transparent', color: '#212121' }}
              onFocus={(e) => (e.target.style.borderColor = '#5C6BC0')}
              onBlur={(e) => (e.target.style.borderColor = 'transparent')}
            />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1" style={{ color: '#9E9E9E' }}>終了時刻</label>
            <div className="flex gap-1">
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="flex-1 px-3 py-2.5 rounded-xl text-sm outline-none"
                style={{ background: '#F5F5F5', border: '1.5px solid transparent', color: '#212121' }}
                onFocus={(e) => (e.target.style.borderColor = '#5C6BC0')}
                onBlur={(e) => (e.target.style.borderColor = 'transparent')}
              />
              {endTime && (
                <button
                  onClick={() => setEndTime('')}
                  className="w-10 h-10 flex items-center justify-center rounded-xl flex-shrink-0"
                  style={{ background: '#FFEBEE' }}
                  title="クリア"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <path d="M18 6L6 18M6 6L18 18" stroke="#EF5350" strokeWidth="2.5" strokeLinecap="round"/>
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 本文 */}
      <div>
        <label className="text-xs font-medium block mb-1" style={{ color: '#9E9E9E' }}>メモ</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="メモを入力…"
          rows={3}
          className="w-full px-3 py-2.5 rounded-xl text-sm outline-none resize-none"
          style={{ background: '#F5F5F5', border: '1.5px solid transparent', color: '#212121' }}
          onFocus={(e) => (e.target.style.borderColor = '#5C6BC0')}
          onBlur={(e) => (e.target.style.borderColor = 'transparent')}
        />
      </div>

      {/* ボタン */}
      <button
        onClick={onSave}
        disabled={!canSave}
        className="w-full py-3 rounded-xl text-sm font-semibold transition-all active:scale-[0.98]"
        style={{
          background: canSave ? 'linear-gradient(135deg, #7986CB, #5C6BC0)' : '#E0E0E0',
          color: canSave ? '#fff' : '#9E9E9E',
          boxShadow: canSave ? '0 4px 12px rgba(92,107,192,0.35)' : 'none',
        }}
      >
        {saveLabel}
      </button>
    </div>
  );
}
