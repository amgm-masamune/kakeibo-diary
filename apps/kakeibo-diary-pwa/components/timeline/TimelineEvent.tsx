"use client";
import { Icon } from "@/components/icons/Icon";

export interface TimelineEventProps {
  /** Visual marker for start- or end-of-day. */
  kind: "wake" | "sleep";
  /** Label, e.g. "起床" / "就寝". */
  label: string;
  /** "06:50" / "25:00" — pre-formatted. */
  time: string;
}

/**
 * A single thin row that marks the wake or sleep boundary in the timeline.
 * Renders an icon circle + label + clock time on the right.
 */
export function TimelineEvent({ kind, label, time }: TimelineEventProps) {
  return (
    <div className="flex items-center gap-3 px-1 py-2">
      <span
        aria-hidden
        className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-surface-2 border border-divider text-ink-2"
      >
        <Icon name={kind === "wake" ? "sun" : "moon"} size={14} />
      </span>
      <span className="text-[13px] font-semibold text-ink-2">{label}</span>
      <span className="ml-auto font-en font-bold text-ink-3 text-[12px] tracking-wide">{time}</span>
    </div>
  );
}
