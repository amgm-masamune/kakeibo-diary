"use client";

import clsx from "clsx";
import Link from "next/link";
import { addDaysYmd, startOfDayJST, weekdayJP } from "@/lib/formatters";

interface Props {
  selected: string;       // YYYY-MM-DD
  today: string;          // YYYY-MM-DD
  expanded?: boolean;
  onToggleExpanded?: () => void;
  hrefFor: (ymd: string) => string;
  hasDataFor?: (ymd: string) => boolean;
}

function startOfWeek(ymd: string): string {
  const d = startOfDayJST(ymd);
  const day = d.getDay(); // 0=Sun..6=Sat
  d.setDate(d.getDate() - day);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${da}`;
}

export function WeekCalendar({
  selected,
  today,
  expanded,
  onToggleExpanded,
  hrefFor,
  hasDataFor,
}: Props) {
  const start = startOfWeek(selected);
  const week = Array.from({ length: 7 }, (_, i) => addDaysYmd(start, i));

  const monthLabel = (() => {
    const d = startOfDayJST(selected);
    return `${d.getFullYear()}年 ${d.getMonth() + 1}月`;
  })();

  return (
    <div className="rounded-md border border-border bg-surface">
      <div className="flex items-center justify-between px-3 py-2">
        <div className="text-[13px] font-semibold text-text-primary">{monthLabel}</div>
        <button
          onClick={onToggleExpanded}
          className="rounded px-2 py-0.5 text-[12px] text-text-secondary hover:bg-accent-50 hover:text-accent-600"
          aria-label={expanded ? "週表示にする" : "月表示にする"}
        >
          {expanded ? "週 ▴" : "月 ▾"}
        </button>
      </div>
      <div className="grid grid-cols-7 border-t border-border text-center">
        {week.map((ymd) => {
          const dow = weekdayJP(`${ymd}T12:00:00+09:00`);
          const day = startOfDayJST(ymd).getDate();
          const isToday = ymd === today;
          const isSelected = ymd === selected;
          const hasData = hasDataFor?.(ymd) ?? false;
          return (
            <Link
              key={ymd}
              href={hrefFor(ymd)}
              className={clsx(
                "relative flex flex-col items-center justify-center gap-0.5 py-2 transition-colors",
                isSelected ? "bg-accent-50" : "hover:bg-bg/60"
              )}
            >
              <span
                className={clsx(
                  "text-[10px] font-semibold uppercase",
                  dow === "日" && "text-[#D9534F]",
                  dow === "土" && "text-accent-600",
                  dow !== "日" && dow !== "土" && "text-text-tertiary"
                )}
              >
                {dow}
              </span>
              <span
                className={clsx(
                  "font-mono-num text-[15px]",
                  isToday
                    ? "inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-primary text-white shadow-accent"
                    : isSelected
                    ? "font-semibold text-accent-700"
                    : "text-text-primary"
                )}
              >
                {day}
              </span>
              {hasData && !isToday && (
                <span className="absolute bottom-1 h-1 w-1 rounded-full bg-accent-400" />
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
