"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Activity, Importance, Payment } from "@/lib/types";
import { useAppStore, newId } from "@/lib/store";
import { Button } from "@/components/common/Button";
import { TagChip } from "@/components/common/TagChip";

interface Props {
  initial?: Activity;
  defaults?: Partial<Activity>;
  onSaved?: (id: string) => void;
  onCancel?: () => void;
}

const IMPORTANCES: Importance[] = ["Low", "Medium", "High"];

function toLocalInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(v: string): string | null {
  if (!v) return null;
  return new Date(v).toISOString();
}

export function ActivityForm({ initial, defaults, onSaved, onCancel }: Props) {
  const router = useRouter();
  const types = useAppStore((s) => s.activityTypes);
  const projects = useAppStore((s) => s.projects).filter((p) => !p.isArchived || initial?.projectIds.includes(p.id));
  const tags = useAppStore((s) => s.tags);
  const activities = useAppStore((s) => s.activities);
  const upsertActivity = useAppStore((s) => s.upsertActivity);

  const base = initial ?? {
    id: newId("act"),
    title: defaults?.title ?? "",
    body: defaults?.body ?? "",
    startedAt: defaults?.startedAt ?? new Date().toISOString(),
    endedAt: defaults?.endedAt ?? null,
    typeId: defaults?.typeId ?? null,
    importance: (defaults?.importance ?? "Medium") as Importance,
    parentId: defaults?.parentId ?? null,
    projectIds: defaults?.projectIds ?? [],
    tagIds: defaults?.tagIds ?? [],
    payments: defaults?.payments ?? [],
  };

  const [title, setTitle] = useState(base.title);
  const [body, setBody] = useState(base.body ?? "");
  const [startedAt, setStartedAt] = useState(toLocalInput(base.startedAt));
  const [endedAt, setEndedAt] = useState(toLocalInput(base.endedAt));
  const [typeId, setTypeId] = useState(base.typeId ?? null);
  const [importance, setImportance] = useState<Importance>(base.importance);
  const [parentId, setParentId] = useState(base.parentId ?? null);
  const [projectIds, setProjectIds] = useState<string[]>(base.projectIds);
  const [tagIds, setTagIds] = useState<string[]>(base.tagIds);
  const [payments, setPayments] = useState<Payment[]>(base.payments);

  const [picker, setPicker] = useState<null | "type" | "project" | "tag" | "parent">(
    null
  );

  const handleSave = () => {
    const sIso = fromLocalInput(startedAt) ?? new Date().toISOString();
    const eIso = endedAt ? fromLocalInput(endedAt) : null;
    const a: Activity = {
      id: base.id,
      title: title.trim() || "(無題)",
      body: body.trim() || undefined,
      startedAt: sIso,
      endedAt: eIso,
      typeId,
      importance,
      parentId,
      projectIds,
      tagIds,
      payments,
    };
    upsertActivity(a);
    onSaved ? onSaved(a.id) : router.back();
  };

  const handleAddPayment = () => {
    setPayments((ps) => [
      ...ps,
      {
        id: newId("pay"),
        amount: 0,
        label: "",
        paidAt: startedAt ? fromLocalInput(startedAt)! : new Date().toISOString(),
        appliedFrom: startedAt ? fromLocalInput(startedAt)! : new Date().toISOString(),
        appliedUntil: endedAt
          ? fromLocalInput(endedAt)!
          : startedAt
          ? fromLocalInput(startedAt)!
          : new Date().toISOString(),
      },
    ]);
  };

  // Apply tag preset on tag select
  const applyTagPreset = (tagId: string) => {
    const tag = tags.find((t) => t.id === tagId);
    if (!tag) return;
    if (tag.presetTypeId && !typeId) setTypeId(tag.presetTypeId);
    if (tag.presetImportance && importance === "Medium") setImportance(tag.presetImportance);
    if (tag.presetProjectIds.length > 0) {
      setProjectIds((curr) => Array.from(new Set([...curr, ...tag.presetProjectIds])));
    }
    if (tag.presetParentActivityId && !parentId) {
      setParentId(tag.presetParentActivityId);
    }
  };

  return (
    <div className="pb-72">
      {/* Sticky save bar */}
      <div className="sticky top-14 z-10 mx-auto flex max-w-[680px] items-center justify-between border-b border-border bg-bg/90 px-3 py-2 backdrop-blur-md">
        <Button variant="ghost" onClick={() => (onCancel ? onCancel() : router.back())}>
          キャンセル
        </Button>
        <Button variant="primary" onClick={handleSave}>
          保存
        </Button>
      </div>

      <div className="mx-auto max-w-[680px] space-y-3 px-3 py-3">
        {/* Title */}
        <div>
          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
            タイトル
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-[18px] font-semibold focus:border-accent-500 focus:outline-none"
            placeholder="何をしたか"
          />
        </div>

        {/* Time */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
              開始
            </label>
            <input
              type="datetime-local"
              value={startedAt}
              onChange={(e) => setStartedAt(e.target.value)}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-[14px] focus:border-accent-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
              終了
            </label>
            <input
              type="datetime-local"
              value={endedAt}
              onChange={(e) => setEndedAt(e.target.value)}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-[14px] focus:border-accent-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Importance */}
        <div>
          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
            重要度
          </label>
          <div className="flex gap-1">
            {IMPORTANCES.map((i) => (
              <button
                key={i}
                onClick={() => setImportance(i)}
                className={`flex-1 rounded-md border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  importance === i
                    ? i === "High"
                      ? "border-[#B83A2C] bg-[#FFE5E1] text-[#B83A2C]"
                      : i === "Low"
                      ? "border-[#3F4248] bg-[#E5E7EB] text-[#3F4248]"
                      : "border-accent-500 bg-accent-50 text-accent-700"
                    : "border-border text-text-secondary hover:bg-bg/60"
                }`}
              >
                {i}
              </button>
            ))}
          </div>
        </div>

        {/* Type */}
        <FieldButton
          label="種類"
          value={typeId ? types.find((t) => t.id === typeId)?.name ?? null : null}
          onClick={() => setPicker(picker === "type" ? null : "type")}
          onClear={typeId ? () => setTypeId(null) : undefined}
        />

        {/* Project */}
        <FieldButton
          label="プロジェクト"
          value={
            projectIds.length > 0
              ? projects
                  .filter((p) => projectIds.includes(p.id))
                  .map((p) => p.title)
                  .join(", ")
              : null
          }
          onClick={() => setPicker(picker === "project" ? null : "project")}
          onClear={projectIds.length > 0 ? () => setProjectIds([]) : undefined}
        />

        {/* Tag */}
        <FieldButton
          label="タグ"
          value={
            tagIds.length > 0
              ? tags
                  .filter((t) => tagIds.includes(t.id))
                  .map((t) => `#${t.name}`)
                  .join(" ")
              : null
          }
          onClick={() => setPicker(picker === "tag" ? null : "tag")}
          onClear={tagIds.length > 0 ? () => setTagIds([]) : undefined}
        />

        {/* Parent */}
        <FieldButton
          label="親アクティビティ"
          value={
            parentId
              ? activities.find((a) => a.id === parentId)?.title ?? null
              : null
          }
          onClick={() => setPicker(picker === "parent" ? null : "parent")}
          onClear={parentId ? () => setParentId(null) : undefined}
        />

        {/* Body */}
        <div>
          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
            本文
          </label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="min-h-32 w-full resize-y rounded-md border border-border bg-surface px-3 py-2 text-[14px] focus:border-accent-500 focus:outline-none"
            placeholder="メモ・詳細"
          />
        </div>

        {/* Payments */}
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="block text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
              支払い
            </label>
            <Button variant="ghost" size="sm" onClick={handleAddPayment}>
              ＋ 追加
            </Button>
          </div>
          {payments.length === 0 ? (
            <p className="text-[12px] text-text-tertiary">なし</p>
          ) : (
            <ul className="space-y-2">
              {payments.map((p, i) => (
                <li
                  key={p.id}
                  className="rounded-md border border-border bg-surface p-2"
                >
                  <div className="flex gap-2">
                    <input
                      value={p.label}
                      onChange={(e) =>
                        setPayments((ps) =>
                          ps.map((x, j) =>
                            j === i ? { ...x, label: e.target.value } : x
                          )
                        )
                      }
                      placeholder="ラベル"
                      className="flex-1 rounded border border-border bg-surface px-2 py-1 text-[13px] focus:border-accent-500 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      value={p.amount}
                      onChange={(e) =>
                        setPayments((ps) =>
                          ps.map((x, j) =>
                            j === i
                              ? { ...x, amount: Number(e.target.value) || 0 }
                              : x
                          )
                        )
                      }
                      className="w-24 rounded border border-border bg-surface px-2 py-1 text-right font-mono-num text-[13px] focus:border-accent-500 focus:outline-none"
                    />
                    <button
                      onClick={() =>
                        setPayments((ps) => ps.filter((_, j) => j !== i))
                      }
                      className="text-[18px] text-text-tertiary hover:text-[#D9534F]"
                      aria-label="削除"
                    >
                      ×
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-1 text-[11px] text-text-tertiary">
                    <label>
                      支払日時
                      <input
                        type="datetime-local"
                        value={toLocalInput(p.paidAt)}
                        onChange={(e) =>
                          setPayments((ps) =>
                            ps.map((x, j) =>
                              j === i
                                ? { ...x, paidAt: fromLocalInput(e.target.value) ?? x.paidAt }
                                : x
                            )
                          )
                        }
                        className="mt-0.5 w-full rounded border border-border bg-surface px-1 py-0.5 text-[11px]"
                      />
                    </label>
                    <label>
                      適用開始
                      <input
                        type="datetime-local"
                        value={toLocalInput(p.appliedFrom)}
                        onChange={(e) =>
                          setPayments((ps) =>
                            ps.map((x, j) =>
                              j === i
                                ? { ...x, appliedFrom: fromLocalInput(e.target.value) ?? x.appliedFrom }
                                : x
                            )
                          )
                        }
                        className="mt-0.5 w-full rounded border border-border bg-surface px-1 py-0.5 text-[11px]"
                      />
                    </label>
                    <label>
                      適用終了
                      <input
                        type="datetime-local"
                        value={toLocalInput(p.appliedUntil)}
                        onChange={(e) =>
                          setPayments((ps) =>
                            ps.map((x, j) =>
                              j === i
                                ? { ...x, appliedUntil: fromLocalInput(e.target.value) ?? x.appliedUntil }
                                : x
                            )
                          )
                        }
                        className="mt-0.5 w-full rounded border border-border bg-surface px-1 py-0.5 text-[11px]"
                      />
                    </label>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Bottom picker panel */}
      {picker && (
        <div className="fixed inset-x-0 bottom-16 z-20 border-t border-border bg-surface shadow-lg">
          <div className="mx-auto max-w-[680px] p-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[13px] font-semibold">
                {picker === "type" && "種類を選択"}
                {picker === "project" && "プロジェクトを選択（複数可）"}
                {picker === "tag" && "タグを選択（複数可）"}
                {picker === "parent" && "親アクティビティを選択"}
              </h3>
              <button
                onClick={() => setPicker(null)}
                className="text-text-tertiary hover:text-text-secondary"
                aria-label="閉じる"
              >
                ×
              </button>
            </div>
            <div className="max-h-56 overflow-y-auto">
              {picker === "type" && (
                <div className="flex flex-wrap gap-1.5">
                  {types.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        setTypeId(t.id);
                        setPicker(null);
                      }}
                      className={`rounded-pill px-2.5 py-1 text-[12px] font-medium ${
                        typeId === t.id ? "text-white" : ""
                      }`}
                      style={{
                        backgroundColor:
                          typeId === t.id ? t.color : `${t.color}22`,
                        color: typeId === t.id ? "#fff" : t.color,
                      }}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              )}
              {picker === "project" && (
                <div className="flex flex-wrap gap-1.5">
                  {projects.map((p) => (
                    <button
                      key={p.id}
                      onClick={() =>
                        setProjectIds((ids) =>
                          ids.includes(p.id)
                            ? ids.filter((x) => x !== p.id)
                            : [...ids, p.id]
                        )
                      }
                      className={`flex items-center gap-1 rounded-pill px-2.5 py-1 text-[12px] font-medium ${
                        projectIds.includes(p.id) ? "text-white" : ""
                      }`}
                      style={{
                        backgroundColor: projectIds.includes(p.id)
                          ? p.color
                          : `${p.color}22`,
                        color: projectIds.includes(p.id) ? "#fff" : p.color,
                      }}
                    >
                      <span>{p.icon ?? "■"}</span>
                      {p.title}
                    </button>
                  ))}
                </div>
              )}
              {picker === "tag" && (
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((t) => (
                    <TagChip
                      key={t.id}
                      name={`#${t.name}`}
                      color={t.color}
                      selected={tagIds.includes(t.id)}
                      onClick={() => {
                        const has = tagIds.includes(t.id);
                        setTagIds((ids) =>
                          has ? ids.filter((x) => x !== t.id) : [...ids, t.id]
                        );
                        if (!has) applyTagPreset(t.id);
                      }}
                    />
                  ))}
                </div>
              )}
              {picker === "parent" && (
                <div className="flex flex-col gap-1">
                  {activities
                    .filter((a) => a.id !== base.id)
                    .slice()
                    .sort(
                      (a, b) =>
                        new Date(b.startedAt).getTime() -
                        new Date(a.startedAt).getTime()
                    )
                    .slice(0, 30)
                    .map((a) => (
                      <button
                        key={a.id}
                        onClick={() => {
                          setParentId(a.id);
                          setPicker(null);
                        }}
                        className={`rounded-md px-2 py-1 text-left text-[13px] ${
                          parentId === a.id
                            ? "bg-accent-50 text-accent-700"
                            : "hover:bg-bg/60"
                        }`}
                      >
                        {a.title}{" "}
                        <span className="text-text-tertiary">
                          ({toLocalInput(a.startedAt).slice(5, 16)})
                        </span>
                      </button>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FieldButton({
  label,
  value,
  onClick,
  onClear,
}: {
  label: string;
  value: string | null;
  onClick: () => void;
  onClear?: () => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
        {label}
      </label>
      <div className="flex gap-1">
        <button
          onClick={onClick}
          className="flex-1 rounded-md border border-border bg-surface px-3 py-2 text-left text-[14px] hover:border-accent-300"
        >
          {value ?? <span className="text-text-tertiary">タップして選択</span>}
        </button>
        {onClear && (
          <button
            onClick={onClear}
            className="rounded-md border border-border px-2 text-text-tertiary hover:text-[#D9534F]"
            aria-label="クリア"
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
}
