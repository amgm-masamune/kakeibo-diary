"use client";
import clsx from "clsx";
import { Icon } from "@/components/icons/Icon";
import { Pill } from "@/components/ui/Pill";
import { KIND_STYLES, type Kind } from "@/lib/domain/kind";
import { durationShort, formatTime, formatYen, minutesBetween } from "@/lib/formatters";
import type { Activity, Tag } from "@/lib/domain/types";

export interface ActivityCardProps {
  activity: Activity;
  /** Presentation kind derived for this row. */
  kind: Kind;
  /** Indent level (0 = root). */
  depth: number;
  /** Total payment amount, pre-summed. */
  paymentTotal: number;
  /** First two tags rendered as pills. */
  tags?: Tag[];
  /** True when this is the very first / very last root of the day — switches the
   *  level-up/down icon to a chevron that scrolls between roots. */
  isFirstRoot?: boolean;
  isLastRoot?: boolean;
  onSelect?: (a: Activity) => void;
  onIndentIn?: (a: Activity) => void;
  onIndentOut?: (a: Activity) => void;
}

const IMPORTANCE_BG: Record<Activity["importance"], string> = {
  high: "bg-importance-high",
  medium: "bg-importance-medium",
  low: "bg-importance-low",
};

export function ActivityCard({
  activity,
  kind,
  depth,
  paymentTotal,
  tags = [],
  isFirstRoot = false,
  isLastRoot = false,
  onSelect,
  onIndentIn,
  onIndentOut,
}: ActivityCardProps) {
  const style = KIND_STYLES[kind];
  const incomplete = activity.endedAt === null;
  const minutes = minutesBetween(activity.startedAt, activity.endedAt);

  return (
    <div className="relative" style={{ paddingLeft: depth * 18 }}>
      {depth > 0 && (
        <span
          aria-hidden
          className="absolute top-0 bottom-0 border-l border-divider"
          style={{ left: (depth - 1) * 18 + 4 }}
        />
      )}
      <button
        type="button"
        onClick={() => onSelect?.(activity)}
        className={clsx(
          "relative w-full text-left flex items-stretch overflow-hidden",
          "rounded-md border border-divider shadow-sm",
          IMPORTANCE_BG[activity.importance],
        )}
      >
        <span aria-hidden className="block w-[3px] shrink-0" style={{ background: style.color }} />
        <div className="flex-1 px-3 py-2 min-w-0">
          <div className="flex items-center gap-2">
            <Pill background={style.soft} color={style.color}>
              <Icon name={style.icon} size={11} />
              <span>{style.label}</span>
            </Pill>
            <span className="font-semibold text-ink-1 text-[14px] truncate">{activity.title}</span>
          </div>
          <div className="mt-1 flex items-center gap-2 flex-wrap text-[12px] text-ink-3">
            <span className="font-en font-semibold text-ink-2">
              {formatTime(activity.startedAt)}
              <span className="mx-1 text-ink-4">→</span>
              {activity.endedAt ? formatTime(activity.endedAt) : "—"}
            </span>
            <span className="font-en text-ink-3">{durationShort(minutes)}</span>
            {paymentTotal > 0 && (
              <span className="font-en font-bold text-ink-1">{formatYen(paymentTotal)}</span>
            )}
            {tags.slice(0, 2).map((t) => (
              <Pill key={t.id} tone="neutral">#{t.name}</Pill>
            ))}
            {incomplete && (
              <Pill background="#FCE9D6" color="#A55F1B">UNCOMPLETE</Pill>
            )}
          </div>
        </div>
        {(onIndentIn || onIndentOut) && (
          <div
            className="flex flex-col items-center justify-center gap-1 pr-2"
            onClick={(e) => e.stopPropagation()}
          >
            <IndentBtn
              variant={isFirstRoot && depth === 0 ? "chevron-up" : "indent-out"}
              disabled={depth === 0 && !isFirstRoot}
              onClick={() => onIndentOut?.(activity)}
              ariaLabel="階層を上げる"
            />
            <IndentBtn
              variant={isLastRoot && depth === 0 ? "chevron-down" : "indent-in"}
              onClick={() => onIndentIn?.(activity)}
              ariaLabel="階層を下げる"
            />
          </div>
        )}
      </button>
    </div>
  );
}

function IndentBtn({
  variant,
  disabled,
  onClick,
  ariaLabel,
}: {
  variant: "chevron-up" | "chevron-down" | "indent-in" | "indent-out";
  disabled?: boolean;
  onClick?: () => void;
  ariaLabel: string;
}) {
  const icon =
    variant === "chevron-up" ? "chev-up" :
    variant === "chevron-down" ? "chev-down" :
    variant === "indent-in" ? "indent-in" : "indent-out";
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onClick}
      className="w-6 h-6 inline-flex items-center justify-center rounded-pill text-ink-4 hover:text-ink-2 hover:bg-surface-2 disabled:opacity-30"
    >
      <Icon name={icon} size={14} />
    </button>
  );
}
