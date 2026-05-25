"use client";
import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { db } from "@/lib/db";
import {
  applyTagPreset,
  commitPending,
  draftFromActivity,
  makeEmptyDraft,
  markUserEdited,
  removeTagPreset,
  type ActivityDraft,
} from "@/lib/domain/tag-presets";
import { saveActivityDraft, loadAncestors, loadSiblings } from "@/lib/db/activities";
import {
  detectConflicts,
  resolveTimeConstraints,
} from "@/lib/domain/activity-constraints";
import type {
  Activity,
  ActivityId,
  ActivityTypeId,
  Importance,
  PaymentLabelId,
  ProjectId,
  TagId,
} from "@/lib/domain/types";
import { fromDatetimeLocalInput, toDatetimeLocalInput } from "@/lib/formatters";

interface Props {
  existing?: Activity;
  /** Used for new activities to preset starting context. */
  presetStartedAt?: string;
  presetParentId?: ActivityId | null;
}

const IMPORTANCE_OPTIONS: { v: Importance; label: string }[] = [
  { v: "low", label: "低" },
  { v: "medium", label: "中" },
  { v: "high", label: "高" },
];

export function ActivityEditor({ existing, presetStartedAt, presetParentId }: Props) {
  const router = useRouter();

  const [draft, setDraft] = useState<ActivityDraft>(() => {
    if (existing) return draftFromActivity(existing);
    const d = makeEmptyDraft();
    if (presetStartedAt) d.startedAt = presetStartedAt;
    if (presetParentId !== undefined) d.parentId = presetParentId;
    return d;
  });

  const types = useLiveQuery(() => db().activityTypes.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db().projects.toArray(), []) ?? [];
  const tags = useLiveQuery(() => db().tags.toArray(), []) ?? [];
  const labels = useLiveQuery(() => db().paymentLabels.toArray(), []) ?? [];

  const tagsById = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);

  const [conflicts, setConflicts] = useState<ReturnType<typeof detectConflicts>>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const placeholder: Activity = {
        id: (draft.id ?? "tmp") as ActivityId,
        title: draft.title,
        body: draft.body,
        startedAt: draft.startedAt,
        endedAt: draft.endedAt,
        typeId: draft.typeId,
        importance: draft.importance,
        parentId: draft.parentId,
        projectIds: draft.projectIds,
        tagIds: draft.tagIds,
        payments: draft.payments,
        orderIndex: 0,
        createdAt: "",
        updatedAt: "",
      };
      const ancestors = draft.parentId ? await loadAncestors(placeholder) : [];
      const siblings = draft.parentId ? await loadSiblings(placeholder) : [];
      const cf = detectConflicts({ draft: placeholder, siblings: siblings.filter((s) => s.id !== placeholder.id), ancestors });
      if (!cancelled) setConflicts(cf);
    })();
    return () => {
      cancelled = true;
    };
  }, [draft.startedAt, draft.endedAt, draft.parentId]);

  function update<K extends keyof ActivityDraft>(field: K, value: ActivityDraft[K]) {
    setDraft((d) => ({ ...d, [field]: value }));
  }

  function toggleTag(tagId: TagId) {
    const tag = tagsById.get(tagId);
    if (!tag) return;
    if (draft.tagIds.includes(tagId)) {
      setDraft(removeTagPreset(draft, tag, tagsById).draft);
    } else {
      setDraft(applyTagPreset(draft, tag, tagsById).draft);
    }
  }

  function toggleProject(pid: ProjectId) {
    setDraft((d) => {
      const next = { ...d, projectIds: [...d.projectIds] };
      const i = next.projectIds.indexOf(pid);
      if (i >= 0) next.projectIds.splice(i, 1);
      else next.projectIds.push(pid);
      // Mark as user-edited so the project is committed
      const set = next.pendingFields.projectIdsFromTagIds.get(pid);
      if (set) next.pendingFields.projectIdsFromTagIds.delete(pid);
      return next;
    });
  }

  function chooseType(id: ActivityTypeId | null) {
    setDraft((d) => {
      const next = markUserEdited(d, "typeId");
      return { ...next, typeId: id };
    });
  }

  function chooseImportance(v: Importance) {
    setDraft((d) => {
      const next = markUserEdited(d, "importance");
      return { ...next, importance: v };
    });
  }

  function addPayment() {
    setDraft((d) => ({
      ...d,
      payments: [
        ...d.payments,
        {
          amount: 0,
          labelId: null,
          paidAt: d.startedAt.slice(0, 10),
          appliedFrom: d.startedAt.slice(0, 10),
          appliedUntil: (d.endedAt ?? d.startedAt).slice(0, 10),
        },
      ],
    }));
  }

  function updatePayment(idx: number, patch: Partial<ActivityDraft["payments"][number]>) {
    setDraft((d) => {
      const list = d.payments.map((p, i) => (i === idx ? { ...p, ...patch } : p));
      return { ...d, payments: list };
    });
  }

  function removePayment(idx: number) {
    setDraft((d) => ({ ...d, payments: d.payments.filter((_, i) => i !== idx) }));
  }

  async function handleSave() {
    if (!draft.title.trim()) {
      alert("タイトルを入力してください");
      return;
    }
    try {
      const committed = commitPending(draft);
      await saveActivityDraft({ draft: committed });
      router.push("/");
    } catch (e) {
      alert((e as Error).message);
    }
  }

  const selectedType = draft.typeId ? types.find((t) => t.id === draft.typeId) : undefined;
  const isPaymentType = selectedType?.isPayment;

  return (
    <div className="max-w-md mx-auto pb-44">
      <header className="glass-header sticky top-0 z-30 px-4 py-3 flex items-center gap-2">
        <button type="button" onClick={() => router.back()} className="text-accent-600">
          戻る
        </button>
        <h1 className="flex-1 text-heading-md font-semibold">
          {existing ? "アクティビティを編集" : "新規アクティビティ"}
        </h1>
        <button
          type="button"
          onClick={handleSave}
          className="px-4 py-1.5 rounded-md bg-gradient-primary text-white font-semibold"
        >
          保存
        </button>
      </header>

      <div className="px-4 space-y-4">
        {conflicts.length > 0 && (
          <div className="rounded-md border border-warning bg-warning/10 px-3 py-2 text-body-md">
            ⚠ {conflicts.map((c) => c.kind === "parent-overrun" ? "親範囲を超えています（保存時に親が拡張されます）" : "直前のアクティビティと時間が重なっています（保存時に短縮されます）").join(" / ")}
          </div>
        )}

        <label className="block">
          <span className="text-caption text-text-secondary">タイトル</span>
          <input
            type="text"
            value={draft.title}
            onChange={(e) => update("title", e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded-md border border-border bg-surface"
            placeholder="例: 朝食"
          />
        </label>

        <label className="block">
          <span className="text-caption text-text-secondary">本文</span>
          <textarea
            value={draft.body ?? ""}
            onChange={(e) => update("body", e.target.value || null)}
            className="mt-1 w-full px-3 py-2 rounded-md border border-border bg-surface min-h-[80px]"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-caption text-text-secondary">開始</span>
            <input
              type="datetime-local"
              value={toDatetimeLocalInput(draft.startedAt)}
              onChange={(e) => update("startedAt", fromDatetimeLocalInput(e.target.value))}
              className="mt-1 w-full px-3 py-2 rounded-md border border-border bg-surface font-mono-num"
            />
          </label>
          <label className="block">
            <span className="text-caption text-text-secondary">終了</span>
            <input
              type="datetime-local"
              value={draft.endedAt ? toDatetimeLocalInput(draft.endedAt) : ""}
              onChange={(e) => update("endedAt", e.target.value ? fromDatetimeLocalInput(e.target.value) : null)}
              className="mt-1 w-full px-3 py-2 rounded-md border border-border bg-surface font-mono-num"
            />
          </label>
        </div>

        <div>
          <div className="text-caption text-text-secondary mb-1">種類</div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => chooseType(null)}
              className={clsx(
                "px-2 py-1 rounded-pill text-caption border",
                draft.typeId === null ? "border-accent-500 bg-accent-50 text-accent-700" : "border-border bg-surface",
              )}
            >
              なし
            </button>
            {types.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => chooseType(t.id)}
                className={clsx(
                  "px-2 py-1 rounded-pill text-caption border",
                  draft.typeId === t.id
                    ? "border-accent-500 bg-accent-50 text-accent-700"
                    : "border-border bg-surface",
                  draft.pendingFields.typeIdFromTagId && draft.typeId === t.id && "italic underline",
                )}
              >
                <span className="inline-block w-2 h-2 rounded-sm mr-1" style={{ background: t.color }} />
                {t.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-caption text-text-secondary mb-1">重要度</div>
          <div className="flex gap-1.5">
            {IMPORTANCE_OPTIONS.map((o) => (
              <button
                key={o.v}
                type="button"
                onClick={() => chooseImportance(o.v)}
                className={clsx(
                  "flex-1 py-1.5 rounded-md border text-caption",
                  draft.importance === o.v
                    ? "border-accent-500 bg-accent-50 text-accent-700"
                    : "border-border bg-surface",
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-caption text-text-secondary mb-1">プロジェクト</div>
          <div className="flex flex-wrap gap-1.5">
            {projects.filter((p) => !p.isArchived).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => toggleProject(p.id)}
                className={clsx(
                  "px-2 py-1 rounded-pill text-caption border",
                  draft.projectIds.includes(p.id)
                    ? "border-accent-500 bg-accent-50 text-accent-700"
                    : "border-border bg-surface",
                  draft.pendingFields.projectIdsFromTagIds.has(p.id) && "italic underline",
                )}
              >
                <span className="inline-block w-2 h-2 rounded-sm mr-1" style={{ background: p.color }} />
                {p.title}
              </button>
            ))}
            {projects.length === 0 && <span className="text-text-tertiary text-caption">プロジェクトはまだありません</span>}
          </div>
        </div>

        <div>
          <div className="text-caption text-text-secondary mb-1">タグ</div>
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleTag(t.id)}
                className={clsx(
                  "px-2 py-1 rounded-pill text-caption border",
                  draft.tagIds.includes(t.id)
                    ? "border-accent-500 bg-accent-50 text-accent-700"
                    : "border-border bg-surface",
                )}
              >
                #{t.name}
              </button>
            ))}
            {tags.length === 0 && <span className="text-text-tertiary text-caption">タグはまだありません</span>}
          </div>
        </div>

        <div className={clsx("rounded-md border p-3", isPaymentType ? "border-accent-500 bg-accent-50" : "border-border bg-surface")}>
          <div className="flex items-center justify-between mb-2">
            <div className="text-body-md font-semibold">支払い</div>
            <button type="button" onClick={addPayment} className="text-caption text-accent-600">
              ＋ 追加
            </button>
          </div>
          <div className="space-y-3">
            {draft.payments.map((p, idx) => (
              <PaymentRow
                key={idx}
                payment={p}
                labels={labels}
                onChange={(patch) => updatePayment(idx, patch)}
                onRemove={() => removePayment(idx)}
              />
            ))}
            {draft.payments.length === 0 && <div className="text-caption text-text-tertiary">支払いはまだありません</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

function PaymentRow({
  payment,
  labels,
  onChange,
  onRemove,
}: {
  payment: ActivityDraft["payments"][number];
  labels: { id: PaymentLabelId; name: string; color: string | null }[];
  onChange: (patch: Partial<ActivityDraft["payments"][number]>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="bg-surface rounded-md p-2 border border-border">
      <div className="flex gap-2">
        <input
          type="number"
          value={payment.amount}
          onChange={(e) => onChange({ amount: Number(e.target.value) })}
          className="w-24 px-2 py-1 rounded border border-border text-right font-mono-num"
          placeholder="0"
        />
        <span className="self-center">円</span>
        <select
          value={payment.labelId ?? ""}
          onChange={(e) => onChange({ labelId: (e.target.value || null) as PaymentLabelId | null })}
          className="flex-1 px-2 py-1 rounded border border-border"
        >
          <option value="">ラベル選択</option>
          {labels.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
        <button type="button" onClick={onRemove} className="text-danger px-2">
          ×
        </button>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2 text-caption">
        <label className="block">
          <span className="text-text-tertiary">支払日</span>
          <input
            type="date"
            value={payment.paidAt}
            onChange={(e) => onChange({ paidAt: e.target.value })}
            className="mt-0.5 w-full px-2 py-1 rounded border border-border font-mono-num"
          />
        </label>
        <label className="block">
          <span className="text-text-tertiary">適用開始</span>
          <input
            type="date"
            value={payment.appliedFrom}
            onChange={(e) => onChange({ appliedFrom: e.target.value })}
            className="mt-0.5 w-full px-2 py-1 rounded border border-border font-mono-num"
          />
        </label>
        <label className="block">
          <span className="text-text-tertiary">適用終了</span>
          <input
            type="date"
            value={payment.appliedUntil}
            onChange={(e) => onChange({ appliedUntil: e.target.value })}
            className="mt-0.5 w-full px-2 py-1 rounded border border-border font-mono-num"
          />
        </label>
      </div>
    </div>
  );
}
