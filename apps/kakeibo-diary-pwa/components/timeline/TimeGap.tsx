"use client";
import { durationShort, formatTime, minutesBetween } from "@/lib/formatters";

export interface TimeGapProps {
  /** ISO time when previous activity ended. */
  fromIso: string;
  /** ISO time when next activity starts. */
  toIso: string;
}

/**
 * Renders a thin divider between two activities to surface untracked time.
 * Only shown when the gap exceeds a configurable threshold (see buildTimelinePlan).
 */
export function TimeGap({ fromIso, toIso }: TimeGapProps) {
  const min = minutesBetween(fromIso, toIso);
  return (
    <div className="flex items-center gap-2 px-1 py-1.5 text-ink-4">
      <span aria-hidden className="flex-1 border-t border-dashed border-ink-5" />
      <span className="font-en text-[10px] font-semibold tracking-wide">
        {formatTime(fromIso)} → {formatTime(toIso)} · 空き時間 {durationShort(min)}
      </span>
      <span aria-hidden className="flex-1 border-t border-dashed border-ink-5" />
    </div>
  );
}
