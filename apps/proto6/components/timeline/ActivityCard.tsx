"use client";

import clsx from "clsx";
import Link from "next/link";
import type { Activity, ActivityType, Project, Tag } from "@/lib/types";
import { formatDuration, formatTime } from "@/lib/formatters";
import { TagChip } from "@/components/common/TagChip";

interface Props {
  activity: Activity;
  type?: ActivityType;
  projects: Project[];     // resolved projects for display
  tags: Tag[];             // resolved tags
  effectiveProjectIds: string[]; // inherited included
  hasChildren?: boolean;
  isFirst?: boolean;
  isLast?: boolean;
  onOpen: (id: string) => void;
  onNext?: (id: string) => void;
  onChild?: (id: string) => void;
  onIndentIn?: (id: string) => void;
  onIndentOut?: (id: string) => void;
  onComplete?: (id: string) => void;
}

const importanceBg: Record<Activity["importance"], string> = {
  High: "#FFF1F0",
  Medium: "#FFFFFF",
  Low: "#F5F5F0",
};

export function ActivityCard({
  activity,
  type,
  projects,
  tags,
  effectiveProjectIds,
  onOpen,
  onNext,
  onChild,
  onIndentIn,
  onIndentOut,
  onComplete,
  isFirst,
  isLast,
}: Props) {
  const isOngoing = !activity.endedAt;
  const totalPay = activity.payments.reduce((s, p) => s + p.amount, 0);
  const ownProjects = projects.filter((p) => activity.projectIds.includes(p.id));
  const inheritedProjects = projects.filter(
    (p) => !activity.projectIds.includes(p.id) && effectiveProjectIds.includes(p.id)
  );
  const tagList = tags.filter((t) => activity.tagIds.includes(t.id));
  const bandColor = type?.color ?? "#D4D6DA";
  const bgColor = importanceBg[activity.importance];

  return (
    <div
      className={clsx(
        "group relative overflow-hidden rounded-md border border-border shadow-sm transition-shadow hover:shadow-md",
      )}
      style={{ backgroundColor: bgColor }}
    >
      {/* Left color band */}
      <div
        aria-hidden
        className="absolute inset-y-0 left-0 w-1"
        style={{ backgroundColor: bandColor }}
      />

      <button
        type="button"
        onClick={() => onOpen(activity.id)}
        className="block w-full pl-3 pr-3 py-2 text-left"
      >
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              {type && (
                <span
                  className="rounded-pill px-1.5 py-px text-[10px] font-semibold uppercase tracking-wider text-white"
                  style={{ backgroundColor: bandColor }}
                  title={type.name}
                >
                  {type.name}
                </span>
              )}
              {isOngoing && (
                <span className="rounded-pill bg-[#F0AD4E] px-1.5 py-px text-[10px] font-semibold text-white">
                  未完了
                </span>
              )}
              <h3 className="truncate text-[14px] font-semibold leading-tight text-text-primary">
                {activity.title}
              </h3>
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-text-secondary">
              <span className="font-mono-num">
                {formatTime(activity.startedAt)}
                {" 〜 "}
                {activity.endedAt ? formatTime(activity.endedAt) : "進行中"}
              </span>
              <span className="text-text-tertiary">·</span>
              <span>{formatDuration(activity.startedAt, activity.endedAt)}</span>
              {totalPay > 0 && (
                <>
                  <span className="text-text-tertiary">·</span>
                  <span className="font-medium text-accent-700">
                    ¥{totalPay.toLocaleString()}
                  </span>
                </>
              )}
            </div>

            {(ownProjects.length > 0 || inheritedProjects.length > 0 || tagList.length > 0) && (
              <div className="mt-1 flex flex-wrap items-center gap-1">
                {ownProjects.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1 rounded-pill px-1.5 py-0.5 text-[11px] font-medium"
                    style={{ backgroundColor: `${p.color}22`, color: p.color }}
                  >
                    <span
                      className="inline-block h-2 w-2 rounded-sm"
                      style={{ backgroundColor: p.color }}
                    />
                    {p.title}
                  </span>
                ))}
                {inheritedProjects.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1 rounded-pill border border-dashed px-1.5 py-0.5 text-[11px] text-text-tertiary"
                    style={{ borderColor: `${p.color}66` }}
                    title="親から継承"
                  >
                    <span
                      className="inline-block h-2 w-2 rounded-sm opacity-60"
                      style={{ backgroundColor: p.color }}
                    />
                    {p.title}
                  </span>
                ))}
                {tagList.map((t) => (
                  <TagChip key={t.id} name={`#${t.name}`} color={t.color} />
                ))}
              </div>
            )}
          </div>
        </div>
      </button>

      {/* Compact action bar (SNS-style) */}
      <div className="flex items-center justify-end gap-1 border-t border-border/70 bg-white/60 px-2 py-1 text-[11px]">
        {isOngoing && onComplete && (
          <button
            onClick={() => onComplete(activity.id)}
            className="rounded px-2 py-0.5 text-[#5CB85C] hover:bg-[#5CB85C]/10"
            title="完了"
          >
            ✓ 完了
          </button>
        )}
        <button
          onClick={() => onChild?.(activity.id)}
          className="rounded px-2 py-0.5 text-text-secondary hover:bg-accent-50 hover:text-accent-600"
          title="直下に追加"
        >
          ＋直下
        </button>
        <button
          onClick={() => onNext?.(activity.id)}
          className="rounded px-2 py-0.5 text-text-secondary hover:bg-accent-50 hover:text-accent-600"
          title="次に追加"
        >
          ＋次
        </button>
        <Link
          href={`/activities/${activity.id}/edit`}
          className="rounded px-2 py-0.5 text-text-secondary hover:bg-accent-50 hover:text-accent-600"
        >
          ✎ 編集
        </Link>
        <button
          onClick={() => onIndentIn?.(activity.id)}
          className="rounded px-1.5 py-0.5 text-text-tertiary hover:bg-accent-50 hover:text-accent-600"
          title="階層を下げる"
        >
          ←
        </button>
        <button
          onClick={() => onIndentOut?.(activity.id)}
          className="rounded px-1.5 py-0.5 text-text-tertiary hover:bg-accent-50 hover:text-accent-600"
          title="階層を上げる"
        >
          →
        </button>
      </div>
    </div>
  );
}
