import type React from "react";
import { IconCalendar, IconPlus } from "@/components/icons/icon";

const WEEKDAY_JP = ["日", "月", "火", "水", "木", "金", "土"] as const;

/** EmptyDay に渡すプロパティ。 */
export interface EmptyDayProps {
  /** YYYY-MM-DD */
  date: string;
  onCreate: () => void;
}

/** date 文字列から曜日（日〜土）を導出する。 */
function getWeekday(date: string): string {
  const idx = new Date(date + "T00:00:00").getDay();
  return WEEKDAY_JP[idx];
}

/**
 * 選択日にアクティビティが存在しないときのプレースホルダーエリア。
 * 新規記録ボタンを提供する。
 */
export function EmptyDay({ date, onCreate }: EmptyDayProps): React.ReactElement {
  const weekday = getWeekday(date);
  // "YYYY-MM-DD" → "MM/DD"
  const shortDate = date.slice(5).replace("-", "/");

  return (
    <div className="mt-4 px-4 py-10 text-center">
      <div className="w-11 h-11 rounded-lg bg-surface-sunken text-text-secondary inline-flex items-center justify-center mb-3.5">
        <IconCalendar size={20} />
      </div>

      <div className="text-base font-medium text-text-primary mb-1">
        {shortDate}（{weekday}）
      </div>

      <div className="text-sm text-text-secondary mb-5 leading-relaxed">
        この日の記録はまだありません。
        <br />
        最初のアクティビティを残してみよう。
      </div>

      <button
        type="button"
        onClick={onCreate}
        className="py-2.5 px-5 rounded-pill text-white border-none shadow-accent text-sm font-medium tracking-[.04em] inline-flex items-center gap-1.5"
        style={{
          background: "linear-gradient(135deg, var(--accent-500), var(--accent-400))",
        }}
      >
        <IconPlus size={16} />
        記録を始める
      </button>
    </div>
  );
}
