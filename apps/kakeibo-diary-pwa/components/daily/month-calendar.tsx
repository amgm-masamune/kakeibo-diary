import type React from "react";

const SELECTED_BG =
  "linear-gradient(150deg, var(--accent-400) 0%, var(--accent-500) 55%, var(--accent-600) 100%)";

const WEEKDAY_HEADERS = ["日", "月", "火", "水", "木", "金", "土"] as const;

/** MonthCalendar に渡すプロパティ。 */
export interface MonthCalendarProps {
  year: number;
  /** 1〜12 */
  month: number;
  /** YYYY-MM-DD */
  selectedDate: string;
  /** YYYY-MM-DD */
  today: string;
  /** 日番号（1〜31）→ アクティビティ件数 */
  dotCountByDay: Record<number, number>;
  onSelect: (date: string) => void;
}

/**
 * 月単位のグリッドカレンダー。
 * 選択日はグラデーション背景、活動がある日はバー状のドットで示す。
 */
export function MonthCalendar({
  year,
  month,
  selectedDate,
  today,
  dotCountByDay,
  onSelect,
}: MonthCalendarProps): React.ReactElement {
  const firstDow = new Date(year, month - 1, 1).getDay();
  const totalDays = new Date(year, month, 0).getDate();

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= totalDays; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="px-4 pt-1 pb-3.5">
      {/* 曜日ヘッダー */}
      <div className="grid grid-cols-7 mb-1">
        {WEEKDAY_HEADERS.map((h, i) => (
          <div
            key={h}
            className="text-xs text-center pb-1"
            style={{
              color:
                i === 0
                  ? "#C44A3B"
                  : i === 6
                  ? "var(--accent-600)"
                  : "var(--text-tertiary)",
            }}
          >
            {h}
          </div>
        ))}
      </div>

      {/* 日付グリッド */}
      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((d, i) => {
          if (d === null) {
            return <div key={i} className="h-10" />;
          }

          const mm = String(month).padStart(2, "0");
          const dd = String(d).padStart(2, "0");
          const date = `${year}-${mm}-${dd}`;
          const selected = date === selectedDate;
          const isToday = date === today;
          const entries = dotCountByDay[d] ?? 0;
          const dotWidth = Math.min(14, 4 + entries * 2);

          return (
            <button
              key={i}
              type="button"
              onClick={() => onSelect(date)}
              aria-label={`${date}を選択`}
              aria-pressed={selected}
              className="h-10 rounded-lg flex flex-col items-center justify-center gap-0.5"
              style={{
                border: isToday ? "1.5px solid var(--accent-400)" : "1px solid transparent",
                background: selected ? SELECTED_BG : "transparent",
                color: selected ? "#fff" : "var(--text-primary)",
              }}
            >
              <span className={selected ? "text-sm font-semibold" : "text-sm font-normal"}>
                {d}
              </span>
              {entries > 0 && (
                <span
                  className="rounded-full"
                  style={{
                    width: dotWidth,
                    height: 2.5,
                    background: selected
                      ? "rgba(255,255,255,.9)"
                      : "var(--accent-300)",
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
