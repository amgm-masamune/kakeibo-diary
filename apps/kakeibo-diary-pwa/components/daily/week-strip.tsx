import { clsx } from "clsx";
import type React from "react";

const SELECTED_BG =
  "linear-gradient(150deg, var(--accent-400) 0%, var(--accent-500) 55%, var(--accent-600) 100%)";

/** 1 日分のデータ。 */
export interface WeekDay {
  /** YYYY-MM-DD */
  date: string;
  /** 1〜31 */
  day: number;
  /** 日月火水木金土 */
  weekday: string;
  /** アクティビティドットに使うプロジェクトカラーキー（例: "life", "kam"）。最大 3 個まで表示。 */
  dotColors: string[];
  isToday: boolean;
}

/** WeekStrip に渡すプロパティ。 */
export interface WeekStripProps {
  /** 7 日分のデータ */
  days: WeekDay[];
  /** YYYY-MM-DD */
  selectedDate: string;
  onSelect: (date: string) => void;
}

/**
 * 1 週間分（7 日）の日付を横一列に並べたストリップ。
 * 選択日はグラデーション背景、活動ドットで記録の有無を表示する。
 */
export function WeekStrip({
  days,
  selectedDate,
  onSelect,
}: WeekStripProps): React.ReactElement {
  return (
    <div className="grid grid-cols-7 gap-1 px-4 pt-1 pb-3.5">
      {days.map((d) => {
        const selected = d.date === selectedDate;
        const isSun = d.weekday === "日";
        const isSat = d.weekday === "土";

        const weekdayColor = selected
          ? "rgba(255,255,255,.85)"
          : isSun
          ? "#C44A3B"
          : isSat
          ? "var(--accent-600)"
          : "var(--text-tertiary)";

        return (
          <button
            key={d.date}
            type="button"
            onClick={() => onSelect(d.date)}
            aria-label={`${d.date}を選択`}
            aria-pressed={selected}
            className={clsx(
              "py-2 pb-2 rounded-xl border border-transparent flex flex-col items-center gap-0.5",
              selected ? "text-white" : "text-text-primary",
            )}
            style={{
              background: selected ? SELECTED_BG : "transparent",
              boxShadow: selected ? "0 6px 16px rgba(46,143,203,.35)" : "none",
            }}
          >
            <span
              className="text-xs font-medium tracking-[.04em]"
              style={{ color: weekdayColor }}
            >
              {d.weekday}
            </span>
            <span
              className={clsx(
                "text-lg leading-tight",
                selected ? "font-semibold" : "font-normal",
              )}
            >
              {d.day}
            </span>
            <span className="flex gap-0.5 h-1 mt-0.5">
              {d.dotColors.slice(0, 3).map((color, i) => (
                <span
                  key={i}
                  className="w-1 h-1 rounded-full"
                  style={{
                    background: selected
                      ? "rgba(255,255,255,.85)"
                      : color
                      ? `var(--proj-${color})`
                      : "var(--text-tertiary)",
                  }}
                />
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}
