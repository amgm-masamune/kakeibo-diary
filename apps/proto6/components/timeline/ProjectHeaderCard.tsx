"use client";

import Link from "next/link";
import type { Project } from "@/lib/types";
import { formatAmount, formatDuration, formatTime } from "@/lib/formatters";

interface Props {
  project: Project;
  firstAt: string;
  lastAt: string;
  totalPay: number;
  onAddChild?: () => void;
}

export function ProjectHeaderCard({
  project,
  firstAt,
  lastAt,
  totalPay,
  onAddChild,
}: Props) {
  return (
    <div className="relative rounded-md border border-border bg-white">
      {/* gradient bar at top */}
      <div
        className="h-1 rounded-t-md"
        style={{
          background: `linear-gradient(90deg, ${project.color} 0%, ${project.color}55 100%)`,
        }}
      />
      <div className="flex items-center gap-2 px-3 py-2">
        <Link
          href={`/projects/${project.id}`}
          className="flex min-w-0 flex-1 items-center gap-2"
        >
          <span
            className="flex h-8 w-8 flex-none items-center justify-center rounded-md text-white"
            style={{ backgroundColor: project.color }}
          >
            <span className="text-base">{project.icon ?? "■"}</span>
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-semibold text-text-primary">
              {project.title}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-text-secondary">
              <span className="font-mono-num">
                {formatTime(firstAt)} 〜 {formatTime(lastAt)}
              </span>
              <span className="text-text-tertiary">·</span>
              <span>{formatDuration(firstAt, lastAt)}</span>
              {totalPay > 0 && (
                <>
                  <span className="text-text-tertiary">·</span>
                  <span className="font-semibold text-accent-700">
                    {formatAmount(totalPay)}
                  </span>
                </>
              )}
            </div>
          </div>
        </Link>
        {onAddChild && (
          <button
            onClick={onAddChild}
            className="rounded-md px-2 py-1 text-[12px] font-medium text-accent-600 hover:bg-accent-50"
          >
            ＋ サブ追加
          </button>
        )}
      </div>
    </div>
  );
}
