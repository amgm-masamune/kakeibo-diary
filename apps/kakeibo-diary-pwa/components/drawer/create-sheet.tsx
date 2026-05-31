"use client";

import { useEffect, useState } from "react";
import type React from "react";
import { useAtom } from "jotai";
import { clsx } from "clsx";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { IconPlus, KindIcon } from "@/components/icons/Icon";
import {
  createSheetOpenAtom,
  createSheetDefaultProjectIdAtom,
  createSheetShowOngoingAtom,
  createSheetDefaultTitleAtom,
  createSheetDefaultTypeIdAtom,
} from "@/state/ui";
import { inferKind } from "@/lib/domain/kind";
import {
  toDatetimeLocalInput,
  fromDatetimeLocalInput,
} from "@/lib/formatters";
import { saveActivityDraft } from "@/lib/db/activities";
import { makeEmptyDraft } from "@/lib/domain/tag-presets";
import type { ActivityType, ActivityTypeId, Importance, Project, ProjectId } from "@/lib/domain/types";

interface CreateSheetProps {
  projectsById: Map<string, Project>;
  activityTypes: ActivityType[];
}

interface FormLabelProps {
  children: React.ReactNode;
  className?: string;
}

/** フォームフィールドのラベル表示用ヘルパー。 */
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

const IMPORTANCE_OPTIONS: { value: Importance; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

/** datetime-local input の共通クラス。 */
const datetimeInputClass =
  "w-full py-[9px] px-[10px] border border-border-strong rounded-md text-[13px] font-[inherit] bg-surface text-text-primary outline-none box-border";

/**
 * アクティビティをすばやく追加するボトムシートフォーム。
 * `createSheetOpenAtom` が true のとき開く。
 */
export function CreateSheet({ projectsById, activityTypes }: CreateSheetProps): React.ReactElement {
  const [open, setOpen] = useAtom(createSheetOpenAtom);
  const [defaultProjectId] = useAtom(createSheetDefaultProjectIdAtom);
  const [showOngoing] = useAtom(createSheetShowOngoingAtom);
  const [defaultTitle] = useAtom(createSheetDefaultTitleAtom);
  const [defaultTypeId] = useAtom(createSheetDefaultTypeIdAtom);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [typeId, setTypeId] = useState<ActivityTypeId | null>(null);
  const [importance, setImportance] = useState<Importance>("medium");
  const [projectId, setProjectId] = useState<ProjectId | "">("");
  const [startInput, setStartInput] = useState("");
  const [endInput, setEndInput] = useState("");

  // シートが開くたびにフォームをリセットする
  useEffect(() => {
    if (open) {
      const now = toDatetimeLocalInput(new Date().toISOString());
      setTitle(defaultTitle || "");
      setBody("");
      setTypeId((defaultTypeId as ActivityTypeId | null) ?? null);
      setImportance("medium");
      setProjectId((defaultProjectId as ProjectId) || "");
      setStartInput(now);
      setEndInput(showOngoing ? "" : "");
    }
  }, [open, defaultProjectId, showOngoing, defaultTitle, defaultTypeId]);

  function handleClose(): void {
    setOpen(false);
  }

  async function handleSubmit(): Promise<void> {
    if (!title.trim()) {
      return;
    }

    const draft = makeEmptyDraft();
    draft.title = title.trim();
    draft.body = body.trim() || null;
    draft.startedAt = startInput ? fromDatetimeLocalInput(startInput) : new Date().toISOString();
    draft.endedAt = endInput ? fromDatetimeLocalInput(endInput) : null;
    draft.typeId = typeId;
    draft.importance = importance;
    draft.projectIds = projectId ? [projectId as ProjectId] : [];

    try {
      await saveActivityDraft({ draft });
      setOpen(false);
    } catch (e) {
      // エラーは将来的にはトースト通知で表示する
      console.error("アクティビティの保存に失敗しました:", e);
    }
  }

  const projects = Array.from(projectsById.values());

  return (
    <BottomSheet open={open} onClose={handleClose} title="記録する" maxHeight="88dvh">
      <div className="px-[18px] pt-2">
        {/* Title input */}
        <label htmlFor="create-sheet-title">
          <FormLabel>アクティビティ名</FormLabel>
        </label>
        <input
          id="create-sheet-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="例: 鎌倉駅前商店街を観光"
          className="w-full py-[11px] px-3 border border-border-strong rounded-md text-[15px] font-[inherit] bg-surface text-text-primary outline-none box-border"
          autoFocus
        />

        {/* Time row */}
        <div className="flex gap-2 mt-3.5">
          <div className="flex-1">
            <label htmlFor="create-sheet-start">
              <FormLabel>開始</FormLabel>
            </label>
            <input
              id="create-sheet-start"
              type="datetime-local"
              value={startInput}
              onChange={(e) => setStartInput(e.target.value)}
              className={datetimeInputClass}
            />
          </div>
          <div className="flex-1">
            <FormLabel>
              終了{" "}
              <span className="text-[9px] font-normal opacity-70">未指定で「進行中」</span>
            </FormLabel>
            <input
              type="datetime-local"
              aria-label="終了"
              value={endInput}
              onChange={(e) => setEndInput(e.target.value)}
              className={datetimeInputClass}
            />
          </div>
        </div>

        {/* Importance chips */}
        <FormLabel className="mt-3.5">重要度</FormLabel>
        <div className="flex gap-1.5">
          {IMPORTANCE_OPTIONS.map((opt) => {
            const isSelected = importance === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setImportance(opt.value)}
                className={clsx(
                  "flex-1 py-2 rounded-md text-[12px] cursor-pointer transition-all duration-[150ms]",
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
          <>
            <FormLabel className="mt-3.5">プロジェクト</FormLabel>
            <div className="flex gap-1.5 flex-wrap">
              {projects.map((p) => {
                const isSelected = projectId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setProjectId(isSelected ? "" : (p.id as ProjectId))}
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
          </>
        )}

        {/* Activity type grid */}
        {activityTypes.length > 0 && (
          <>
            <FormLabel className="mt-3.5">種類</FormLabel>
            <div className="grid grid-cols-4 gap-1.5">
              {activityTypes.map((t) => {
                const isSelected = typeId === t.id;
                const kind = inferKind(t.name);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTypeId(isSelected ? null : (t.id as ActivityTypeId))}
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
          </>
        )}
        {/* Memo */}
        <label htmlFor="create-sheet-memo">
          <FormLabel className="mt-3.5">メモ</FormLabel>
        </label>
        <textarea
          id="create-sheet-memo"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="補足メモを入力"
          rows={3}
          className="w-full py-[9px] px-[10px] border border-border-strong rounded-md text-[13px] font-[inherit] bg-surface text-text-primary outline-none box-border resize-y"
        />
      </div>

      {/* CTAs */}
      <div className="flex gap-2 px-[18px] pt-[18px] pb-1 mt-3 border-t border-border">
        <button
          type="button"
          onClick={handleClose}
          className="flex-1 py-[11px] rounded-md border border-border bg-surface text-text-secondary text-[14px] font-medium cursor-pointer"
        >
          キャンセル
        </button>
        <button
          type="button"
          onClick={() => void handleSubmit()}
          className="flex-[2] py-[11px] rounded-md border-0 bg-gradient-accent text-white text-[14px] font-semibold cursor-pointer flex items-center justify-center gap-1.5 shadow-accent"
        >
          <IconPlus size={16} />
          記録する
        </button>
      </div>

      {/* Bottom padding */}
      <div className="h-2" />
    </BottomSheet>
  );
}
