"use client";

import type React from "react";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { IconChevLeft, IconClose, IconPlus, KindIcon } from "@/components/icons/Icon";
import { useActivityEditor } from "@/hooks/useActivityEditor";
import { inferKind } from "@/lib/domain/kind";
import {
  toDatetimeLocalInput,
  fromDatetimeLocalInput,
  splitDateTime,
  joinDateTime,
} from "@/lib/formatters";
import type { Activity, ActivityId, ActivityTypeId, Importance, PaymentLabel, ProjectId } from "@/lib/domain/types";
import type { PaymentDraft } from "@/lib/domain/tag-presets";

interface ActivityEditorProps {
  existing?: Activity;
  presetStartedAt?: string;
  presetParentId?: string | null;
}

interface FormLabelProps {
  children: React.ReactNode;
  className?: string;
}

/** フォームフィールドのラベル。 */
function FormLabel({ children, className }: FormLabelProps): React.ReactElement {
  return (
    <div
      className={clsx(
        "text-[11px] font-semibold tracking-[.1em] text-text-tertiary mb-1.5 uppercase",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** テキスト系 input / textarea の共通クラス。 */
const inputClass =
  "w-full py-[11px] px-3 border border-border-strong rounded-md text-[14px] font-[inherit] bg-surface text-text-primary outline-none box-border";

/** datetime-local input の共通クラス。 */
const datetimeInputClass =
  "w-full py-[9px] px-[10px] border border-border-strong rounded-md text-[13px] font-[inherit] bg-surface text-text-primary outline-none box-border";

const IMPORTANCE_OPTIONS: { value: Importance; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

/**
 * アクティビティの新規作成・編集フォームページコンポーネント。
 * `/activities/new` および `/activities/[id]/edit` で使用する。
 */
export function ActivityEditor({
  existing,
  presetStartedAt,
  presetParentId,
}: ActivityEditorProps): React.ReactElement {
  const router = useRouter();

  const {
    draft,
    types,
    projects,
    labels,
    isPaymentType,
    update,
    toggleProject,
    chooseType,
    chooseImportance,
    addPayment,
    updatePayment,
    removePayment,
    save,
  } = useActivityEditor({
    existing,
    presetStartedAt,
    presetParentId: (presetParentId ?? null) as ActivityId | null,
  });

  const startLocal = toDatetimeLocalInput(draft.startedAt);
  const endLocal = draft.endedAt ? toDatetimeLocalInput(draft.endedAt) : "";
  const startSplit = splitDateTime(startLocal);
  const endSplit = splitDateTime(endLocal);

  return (
    <div className="max-w-[640px] mx-auto pb-20 min-h-dvh">
      {/* Glass header */}
      <header className="glass-header sticky top-0 z-30 flex items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="戻る"
          className="w-[34px] h-[34px] flex items-center justify-center rounded-md bg-surface-sunken text-text-secondary border-0 cursor-pointer shrink-0"
        >
          <IconChevLeft size={16} />
        </button>

        <h1 className="flex-1 m-0 text-[15px] font-semibold text-text-primary overflow-hidden text-ellipsis whitespace-nowrap">
          {existing ? "アクティビティを編集" : "新しいアクティビティ"}
        </h1>

        <button
          type="button"
          onClick={() => void save()}
          className="py-[7px] px-4 rounded-pill bg-gradient-accent text-white border-0 text-[13px] font-semibold cursor-pointer shadow-accent shrink-0"
        >
          保存
        </button>
      </header>

      {/* Form body */}
      <div className="px-[18px] pt-5">
        {/* Title */}
        <FormLabel>タイトル</FormLabel>
        <input
          type="text"
          value={draft.title}
          onChange={(e) => update("title", e.target.value)}
          placeholder="例: 鎌倉駅前商店街を観光"
          className={clsx(inputClass, "text-[15px]")}
          autoFocus={!existing}
        />

        {/* Time row（日付欄＋時刻欄に分割・新規⑪b）*/}
        <div className="flex gap-2 mt-4">
          <div className="flex-1">
            <FormLabel>開始</FormLabel>
            <div className="flex gap-1">
              <input
                type="date"
                aria-label="開始 日付"
                value={startSplit.date}
                onChange={(e) => {
                  const newDate = e.target.value;
                  update("startedAt", fromDatetimeLocalInput(joinDateTime(newDate, startSplit.time || "00:00")));
                }}
                className={datetimeInputClass}
              />
              <input
                type="time"
                aria-label="開始 時刻"
                value={startSplit.time}
                onChange={(e) => {
                  const newTime = e.target.value;
                  update("startedAt", fromDatetimeLocalInput(joinDateTime(startSplit.date, newTime)));
                }}
                className={datetimeInputClass}
              />
            </div>
          </div>
          <div className="flex-1">
            <FormLabel>
              終了{" "}
              <span className="text-[9px] font-normal opacity-70">
                未指定で「進行中」
              </span>
            </FormLabel>
            <div className="flex gap-1">
              <input
                type="date"
                aria-label="終了 日付"
                value={endSplit.date}
                onChange={(e) => {
                  const newDate = e.target.value;
                  if (!newDate) {
                    update("endedAt", null);
                  } else {
                    update("endedAt", fromDatetimeLocalInput(joinDateTime(newDate, endSplit.time || "00:00")));
                  }
                }}
                className={datetimeInputClass}
              />
              <input
                type="time"
                aria-label="終了 時刻"
                value={endSplit.time}
                onChange={(e) => {
                  const newTime = e.target.value;
                  if (!newTime && !endSplit.date) {
                    update("endedAt", null);
                  } else {
                    const date = endSplit.date || startSplit.date;
                    update("endedAt", fromDatetimeLocalInput(joinDateTime(date, newTime)));
                  }
                }}
                className={datetimeInputClass}
              />
            </div>
          </div>
        </div>

        {/* Importance chips */}
        <FormLabel className="mt-4">重要度</FormLabel>
        <div className="flex gap-1.5">
          {IMPORTANCE_OPTIONS.map((opt) => {
            const isSelected = draft.importance === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => chooseImportance(opt.value)}
                className={clsx(
                  "flex-1 py-[9px] rounded-md text-[13px] cursor-pointer transition-all duration-[150ms]",
                  isSelected
                    ? "border-[1.5px] border-accent-500 bg-accent-50 text-accent-600 font-semibold"
                    : "border border-border bg-surface text-text-secondary font-medium",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Project selector */}
        {projects.length > 0 && (
          <div className="mt-4">
            <FormLabel>プロジェクト</FormLabel>
            <div className="flex gap-1.5 flex-wrap">
              {projects.map((p) => {
                const isSelected = draft.projectIds.includes(p.id as ProjectId);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleProject(p.id as ProjectId)}
                    className={clsx(
                      "inline-flex items-center gap-1 py-1.5 pl-2 pr-3 rounded-pill text-[12px] font-medium cursor-pointer transition-all duration-[150ms]",
                      isSelected
                        ? "border-[1.5px]"
                        : "border border-border bg-surface text-text-secondary",
                    )}
                    style={
                      isSelected
                        ? {
                            borderColor: `var(--proj-${p.color})`,
                            background: `var(--proj-${p.color}-soft)`,
                            color: `var(--proj-${p.color}-text)`,
                          }
                        : undefined
                    }
                  >
                    <span
                      className="w-2 h-2 rounded shrink-0"
                      style={{ background: `var(--proj-${p.color})` }}
                    />
                    {p.title}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Activity type grid */}
        {types.length > 0 && (
          <div className="mt-4">
            <FormLabel>種類</FormLabel>
            <div className="grid grid-cols-4 gap-1.5">
              {types.map((t) => {
                const isSelected = draft.typeId === t.id;
                const kind = inferKind(t.name);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => chooseType(isSelected ? null : (t.id as ActivityTypeId))}
                    className={clsx(
                      "flex flex-col items-center gap-1 py-[9px] px-1 rounded-md text-[10.5px] font-semibold cursor-pointer transition-all duration-[150ms]",
                      isSelected
                        ? "border-[1.5px] border-accent-500 bg-accent-50 text-accent-600"
                        : "border border-border bg-surface text-text-secondary",
                    )}
                  >
                    <KindIcon kindId={kind} size={18} />
                    <span>{t.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Body / note */}
        <div className="mt-4">
          <FormLabel>メモ</FormLabel>
          <textarea
            value={draft.body ?? ""}
            onChange={(e) => update("body", e.target.value || null)}
            placeholder="詳細や記録をここに…"
            rows={4}
            className={clsx(inputClass, "resize-y leading-[1.6]")}
          />
        </div>

        {/* Payment rows — shown only when the type has isPayment=true */}
        {isPaymentType && (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <FormLabel className="mb-0">支払い</FormLabel>
              <button
                type="button"
                onClick={addPayment}
                className="flex items-center gap-1 text-[12px] font-semibold text-accent-600 border-0 bg-transparent cursor-pointer py-0.5 px-1.5 rounded"
              >
                <IconPlus size={13} />
                追加
              </button>
            </div>

            {draft.payments.length === 0 && (
              <div className="text-[13px] text-text-tertiary py-2.5 px-3 bg-surface-sunken rounded-md text-center">
                支払いがありません
              </div>
            )}

            {draft.payments.map((p, idx) => (
              <PaymentRow
                key={p._key}
                payment={p}
                labelOptions={labels}
                onUpdate={(patch) => updatePayment(idx, patch)}
                onRemove={() => removePayment(idx)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Bottom save button */}
      <div className="fixed bottom-[env(safe-area-inset-bottom,0px)] left-0 right-0 flex px-[18px] py-3 bg-[rgba(238,241,245,0.92)] backdrop-blur-[12px] border-t border-border z-30 justify-center">
        <button
          type="button"
          onClick={() => void save()}
          className="w-full max-w-[600px] py-[13px] rounded-md bg-gradient-accent text-white border-0 text-[15px] font-semibold cursor-pointer shadow-accent"
        >
          {existing ? "変更を保存" : "記録する"}
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Payment row sub-component
// ─────────────────────────────────────────────────────────────

interface PaymentRowProps {
  payment: PaymentDraft;
  labelOptions: PaymentLabel[];
  onUpdate: (patch: Partial<PaymentDraft>) => void;
  onRemove: () => void;
}

/** 支払い1行の入力フォーム。 */
function PaymentRow({
  payment,
  labelOptions,
  onUpdate,
  onRemove,
}: PaymentRowProps): React.ReactElement {
  return (
    <div className="flex gap-2 items-center px-3 py-2.5 bg-surface-sunken rounded-md border border-border mb-1.5">
      {/* Label selector */}
      <select
        value={payment.labelId ?? ""}
        onChange={(e) =>
          onUpdate({ labelId: (e.target.value || null) as typeof payment.labelId })
        }
        className="flex-[2] py-[7px] px-2 rounded-lg border border-border bg-surface text-text-primary text-[13px] font-[inherit] outline-none"
      >
        <option value="">未分類</option>
        {labelOptions.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
      </select>

      {/* Amount input */}
      <input
        type="number"
        min={0}
        value={payment.amount}
        onChange={(e) => onUpdate({ amount: Number(e.target.value) })}
        placeholder="0"
        className="flex-1 py-[7px] px-2 rounded-lg border border-border bg-surface text-text-primary text-[13px] font-mono outline-none text-right min-w-0"
      />
      <span className="text-[12px] text-text-tertiary shrink-0">円</span>

      {/* Remove button */}
      <button
        type="button"
        onClick={onRemove}
        aria-label="この支払いを削除"
        className="w-7 h-7 flex items-center justify-center rounded-full bg-surface border border-border text-text-tertiary cursor-pointer shrink-0"
      >
        <IconClose size={13} />
      </button>
    </div>
  );
}
