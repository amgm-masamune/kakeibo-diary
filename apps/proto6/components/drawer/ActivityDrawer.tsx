"use client";

import Link from "next/link";
import { useState } from "react";
import type { Activity, ActivityType, Project, Tag } from "@/lib/types";
import {
  formatAmount,
  formatDuration,
  formatTime,
} from "@/lib/formatters";
import { TagChip } from "@/components/common/TagChip";
import { Button } from "@/components/common/Button";

interface Props {
  open: boolean;
  activity: Activity | null;
  activityTypes: ActivityType[];
  projects: Project[];
  tags: Tag[];
  onClose: () => void;
  onComplete: (id: string, endedAt: string) => void;
}

function toLocalDatetimeInputValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ActivityDrawer({
  open,
  activity,
  activityTypes,
  projects,
  tags,
  onClose,
  onComplete,
}: Props) {
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [completeAt, setCompleteAt] = useState<string>("");

  if (!open || !activity) return null;
  const type = activity.typeId
    ? activityTypes.find((t) => t.id === activity.typeId)
    : undefined;
  const projs = projects.filter((p) => activity.projectIds.includes(p.id));
  const tagList = tags.filter((t) => activity.tagIds.includes(t.id));
  const totalPay = activity.payments.reduce((s, p) => s + p.amount, 0);
  const isOngoing = !activity.endedAt;

  const handleStartComplete = () => {
    const now = new Date();
    setCompleteAt(toLocalDatetimeInputValue(now.toISOString()));
    setShowCompleteDialog(true);
  };

  const confirmComplete = () => {
    if (!activity || !completeAt) return;
    const iso = new Date(completeAt).toISOString();
    onComplete(activity.id, iso);
    setShowCompleteDialog(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40">
      {/* backdrop */}
      <button
        aria-label="閉じる"
        onClick={onClose}
        className="absolute inset-0 bg-black/30 animate-fade-in"
      />
      {/* sheet */}
      <div className="absolute inset-x-0 bottom-0 rounded-t-lg border-t border-border bg-surface shadow-lg animate-slide-up">
        <div className="mx-auto max-w-[680px] p-4 pb-6">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />

          <div className="flex flex-wrap items-center gap-1 mb-2">
            {type && (
              <span
                className="rounded-pill px-2 py-px text-[11px] font-semibold uppercase tracking-wider text-white"
                style={{ backgroundColor: type.color }}
              >
                {type.name}
              </span>
            )}
            {tagList.map((t) => (
              <TagChip key={t.id} name={`#${t.name}`} color={t.color} />
            ))}
            {isOngoing && (
              <span className="rounded-pill bg-[#F0AD4E] px-2 py-px text-[11px] font-semibold text-white">
                未完了
              </span>
            )}
          </div>

          <h2 className="font-display text-[20px] font-semibold leading-tight text-text-primary">
            {activity.title}
          </h2>

          <div className="mt-2 rounded-md border border-border bg-bg/40 px-3 py-2">
            <div className="text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
              時間帯
            </div>
            <div className="mt-1 flex items-center gap-3">
              <div className="font-mono-num text-[18px] font-semibold text-text-primary">
                {formatTime(activity.startedAt)}
              </div>
              <TimeBar
                start={activity.startedAt}
                end={activity.endedAt ?? new Date().toISOString()}
              />
              <div className="font-mono-num text-[18px] font-semibold text-text-primary">
                {activity.endedAt ? formatTime(activity.endedAt) : "—"}
              </div>
            </div>
            <div className="mt-1 text-[12px] text-text-secondary">
              所要 {formatDuration(activity.startedAt, activity.endedAt)}
            </div>
          </div>

          {projs.length > 0 && (
            <div className="mt-3">
              <div className="text-[11px] font-medium uppercase tracking-wider text-text-tertiary mb-1">
                プロジェクト
              </div>
              <div className="flex flex-wrap gap-1.5">
                {projs.map((p) => (
                  <Link
                    key={p.id}
                    href={`/projects/${p.id}`}
                    className="inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-[12px] font-medium"
                    style={{
                      backgroundColor: `${p.color}22`,
                      color: p.color,
                    }}
                  >
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: p.color }}
                    />
                    {p.title}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {totalPay > 0 && (
            <div className="mt-3 rounded-md bg-accent-50 px-3 py-2">
              <div className="text-[11px] font-medium uppercase tracking-wider text-accent-700">
                支払い合計
              </div>
              <div className="mt-0.5 font-mono-num text-[22px] font-bold text-accent-700">
                {formatAmount(totalPay)}
              </div>
              <ul className="mt-1 space-y-0.5 text-[12px] text-text-secondary">
                {activity.payments.map((p) => (
                  <li key={p.id} className="flex justify-between">
                    <span>{p.label}</span>
                    <span className="font-mono-num">{formatAmount(p.amount)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-4 flex gap-2">
            {isOngoing && (
              <Button variant="primary" onClick={handleStartComplete}>
                ✓ 完了
              </Button>
            )}
            <Button variant="secondary">
              <Link href={`/activities/${activity.id}`}>詳細</Link>
            </Button>
            <Button variant="ghost">
              <Link href={`/activities/${activity.id}/edit`}>編集</Link>
            </Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={onClose}>
              閉じる
            </Button>
          </div>
        </div>
      </div>

      {/* Complete dialog */}
      {showCompleteDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 animate-fade-in">
          <div className="w-full max-w-sm rounded-lg bg-surface p-5 shadow-lg">
            <h3 className="font-display text-[18px] font-semibold">完了時刻</h3>
            <p className="mt-1 text-[12px] text-text-secondary">
              アクティビティの終了時刻を確定します。
            </p>
            <input
              type="datetime-local"
              value={completeAt}
              onChange={(e) => setCompleteAt(e.target.value)}
              className="mt-3 w-full rounded-md border border-border bg-surface px-3 py-2 text-[14px] focus:border-accent-500 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setShowCompleteDialog(false)}>
                キャンセル
              </Button>
              <Button variant="primary" onClick={confirmComplete}>
                完了
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TimeBar({ start, end }: { start: string; end: string }) {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  const total = Math.max(60_000, e - s);
  // Visualise as a horizontal bar with start/end markers
  return (
    <div className="flex-1">
      <div className="relative h-2 rounded-pill bg-accent-100">
        <div
          className="absolute inset-y-0 left-0 rounded-pill bg-gradient-primary"
          style={{ width: "100%" }}
        />
        <span className="absolute -top-1 left-0 h-4 w-1 rounded-full bg-accent-700" />
        <span className="absolute -top-1 right-0 h-4 w-1 rounded-full bg-accent-700" />
      </div>
      <div className="mt-0.5 text-center font-mono-num text-[10px] text-text-tertiary">
        {Math.round(total / 60000)} 分
      </div>
    </div>
  );
}
