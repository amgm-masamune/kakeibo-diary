"use client";

import clsx from "clsx";
import Link from "next/link";
import { addDaysYmd, startOfDayJST, weekdayJP } from "@/lib/formatters";

interface Props {
  selected: string;
  today: string;
  hrefFor: (ymd: string) => string;
  hasDataFor?: (ymd: string) => boolean;
  onCollapse?: () => void;
}

export function MonthCalendar({
  selected,
  today,
  hrefFor,
  hasDataFor,
  onCollapse,
}: Props) {
  const sel = startOfDayJST(selected);
  const monthStart = new Date(sel.getFullYear(), sel.getMonth(), 1);
  const monthLabel = `${monthStart.getFullYear()}年 ${monthStart.getMonth() + 1}月`;

  // start from previous Sunday
  const firstDow = monthStart.getDay();
  const grid: string[] = [];
  const cur = new Date(monthStart);
  cur.setDate(cur.getDate() - firstDow);
  for (let i = 0; i < 42; i++) {
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, "0");
    const d = String(cur.getDate()).padStart(2, "0");
    grid.push(`${y}-${m}-${d}`);
    cur.setDate(cur.getDate() + 1);
  }

  const wdLabels = ["日", "月", "火", "水", "木", "金", "土"];

  return (
    <div className="rounded-md border border-border bg-surface">
      <div className="flex items-center justify-between px-3 py-2">
        <div className="text-[13px] font-semibold text-text-primary">{monthLabel}</div>
        <button
          onClick={onCollapse}
          className="rounded px-2 py-0.5 text-[12px] text-text-secondary hover:bg-accent-50 hover:text-accent-600"
        >
          週 ▴
        </button>
      </div>
      <div className="grid grid-cols-7 border-t border-border text-center text-[11px]">
        {wdLabels.map((w) => (
          <div
            key={w}
            className={clsx(
              "py-1 font-semibold",
              w === "日" && "text-[#D9534F]",
              w === "土" && "text-accent-600",
              w !== "日" && w !== "土" && "text-text-tertiary"
            )}
          >
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 border-t border-border">
        {grid.map((ymd) => {
          const d = startOfDayJST(ymd);
          const isOtherMonth = d.getMonth() !== sel.getMonth();
          const isToday = ymd === today;
          const isSelected = ymd === selected;
          const hasData = hasDataFor?.(ymd) ?? false;
          const dow = weekdayJP(`${ymd}T12:00:00+09:00`);
          return (
            <Link
              key={ymd}
              href={hrefFor(ymd)}
              className={clsx(
                "relative flex h-12 flex-col items-center justify-center transition-colors",
                isSelected ? "bg-accent-50" : "hover:bg-bg/60",
                isOtherMonth && "opacity-40"
              )}
            >
              <span
                className={clsx(
                  "font-mono-num text-[13px]",
                  isToday
                    ? "inline-flex h-6 w-6 items-center justify-center rounded-full bg-gradient-primary text-white"
                    : isSelected
                    ? "font-semibold text-accent-700"
                    : dow === "日"
                    ? "text-[#D9534F]"
                    : dow === "土"
                    ? "text-accent-600"
                    : "text-text-primary"
                )}
              >
                {d.getDate()}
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
