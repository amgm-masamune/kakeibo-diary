"use client";
import clsx from "clsx";
import { formatYen } from "@/lib/formatters";

export interface DailySummaryProps {
  /** e.g. "鎌倉旅行1日目 ・ 曇りのち晴れ 21°" */
  title: string;
  /** Multi-line note shown under the title. */
  note?: string | null;
  /** "06:50" → "01:00" — strings to keep flexible formatting (>=24h, etc). */
  wakeLabel: string;
  endLabel: string;
  /** Stat trio shown at the bottom. */
  activityCount: number;
  totalSpent: number;
  sleepLabel: string;
  onClick?: () => void;
}

export function DailySummary({
  title, note, wakeLabel, endLabel, activityCount, totalSpent, sleepLabel, onClick,
}: DailySummaryProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "mx-4 mt-3 w-[calc(100%-2rem)] block text-left",
        "bg-surface rounded-lg border border-divider shadow-sm overflow-hidden",
        "hover:shadow-md transition-shadow",
      )}
    >
      <div className="flex items-center justify-between px-4 pt-3">
        <div className="flex items-center gap-2">
          <span aria-hidden className="block w-2 h-2 rounded-full bg-accent-500" />
          <span className="font-en text-[10px] tracking-[0.18em] font-bold text-ink-3">DAILY</span>
        </div>
        <span className="font-en text-[11px] font-semibold text-ink-3 bg-surface-2 border border-divider px-2 py-0.5 rounded-pill">
          起床 {wakeLabel} → {endLabel}
        </span>
      </div>
      <div className="px-4 pt-2 font-display text-[18px] leading-snug text-ink-1">{title}</div>
      {note && (
        <div className="px-4 pt-1 text-body-sm text-ink-3 whitespace-pre-wrap">{note}</div>
      )}
      <div className="grid grid-cols-3 gap-1 px-4 mt-3 pb-3">
        <Stat label="ACTIVITIES" value={`${activityCount}`} unit="items" />
        <Stat label="SPENT" value={formatYen(totalSpent)} />
        <Stat label="SLEEP" value={sleepLabel} />
      </div>
    </button>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="flex flex-col">
      <span className="font-en text-[9px] tracking-[0.18em] font-bold text-ink-4">{label}</span>
      <span className="font-en text-[16px] font-bold text-ink-1 mt-0.5">
        {value}
        {unit && <span className="text-[10px] font-semibold text-ink-3 ml-1">{unit}</span>}
      </span>
    </div>
  );
}
