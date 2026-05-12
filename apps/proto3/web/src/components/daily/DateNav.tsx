import * as React from "react";
import { Link } from "@tanstack/react-router";
import {
  WEEKDAY_JP,
  addDays,
  formatYMD,
  startOfWeek,
  today,
} from "../../lib/utils";

interface Props {
  date: string;
}

export const DateNav: React.FC<Props> = ({ date }) => {
  const [view, setView] = React.useState<"week" | "month">("week");
  const current = new Date(`${date}T00:00:00`);
  const todayYmd = formatYMD(today());

  if (view === "week") {
    const weekStart = startOfWeek(current);
    const days = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));
    return (
      <div className="border-b border-slate-200 px-2 py-2">
        <div className="mb-1 flex items-center justify-between text-sm">
          <Link
            to="/daily/$date"
            params={{ date: formatYMD(addDays(weekStart, -7)) }}
            className="px-2 text-slate-500"
          >
            ‹
          </Link>
          <div className="font-medium">
            {current.getFullYear()}/{current.getMonth() + 1}/
            {current.getDate()} ({WEEKDAY_JP[current.getDay()]})
          </div>
          <button
            onClick={() => setView("month")}
            className="rounded px-2 text-slate-500"
            aria-label="カレンダー表示"
          >
            ▾
          </button>
          <Link
            to="/daily/$date"
            params={{ date: formatYMD(addDays(weekStart, 7)) }}
            className="px-2 text-slate-500"
          >
            ›
          </Link>
        </div>
        <div className="grid grid-cols-7">
          {days.map((d) => {
            const ymd = formatYMD(d);
            const isCurrent = ymd === date;
            const isToday = ymd === todayYmd;
            return (
              <Link
                key={ymd}
                to="/daily/$date"
                params={{ date: ymd }}
                className={`flex flex-col items-center py-1 text-xs ${
                  isCurrent
                    ? "rounded bg-slate-900 text-white"
                    : isToday
                      ? "text-slate-900 font-semibold"
                      : "text-slate-600"
                }`}
              >
                <span className="text-[10px]">{WEEKDAY_JP[d.getDay()]}</span>
                <span>{d.getDate()}</span>
              </Link>
            );
          })}
        </div>
      </div>
    );
  }

  // month view
  const monthStart = new Date(current.getFullYear(), current.getMonth(), 1);
  const firstDayOffset = monthStart.getDay();
  const daysInMonth = new Date(
    current.getFullYear(),
    current.getMonth() + 1,
    0,
  ).getDate();
  const cells: Array<Date | null> = [];
  for (let i = 0; i < firstDayOffset; i++) cells.push(null);
  for (let i = 1; i <= daysInMonth; i++)
    cells.push(new Date(current.getFullYear(), current.getMonth(), i));

  const prevMonth = new Date(current.getFullYear(), current.getMonth() - 1, 1);
  const nextMonth = new Date(current.getFullYear(), current.getMonth() + 1, 1);

  return (
    <div className="border-b border-slate-200 px-2 py-2">
      <div className="mb-1 flex items-center justify-between text-sm">
        <Link
          to="/daily/$date"
          params={{ date: formatYMD(prevMonth) }}
          className="px-2 text-slate-500"
        >
          ‹
        </Link>
        <div className="font-medium">
          {current.getFullYear()}年{current.getMonth() + 1}月
        </div>
        <button
          onClick={() => setView("week")}
          className="rounded px-2 text-slate-500"
          aria-label="1週間表示"
        >
          ▴
        </button>
        <Link
          to="/daily/$date"
          params={{ date: formatYMD(nextMonth) }}
          className="px-2 text-slate-500"
        >
          ›
        </Link>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAY_JP.map((w) => (
          <div key={w} className="text-center text-[10px] text-slate-500">
            {w}
          </div>
        ))}
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const ymd = formatYMD(d);
          const isCurrent = ymd === date;
          return (
            <Link
              key={ymd}
              to="/daily/$date"
              params={{ date: ymd }}
              className={`flex h-8 items-center justify-center rounded text-xs ${
                isCurrent
                  ? "bg-slate-900 text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {d.getDate()}
            </Link>
          );
        })}
      </div>
    </div>
  );
};
