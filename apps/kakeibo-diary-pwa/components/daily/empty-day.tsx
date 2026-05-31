import type React from "react";
import { IconCalendar } from "@/components/icons/Icon";
import { KindIcon } from "@/components/icons/Icon";

const WEEKDAY_JP = ["日", "月", "火", "水", "木", "金", "土"] as const;

/** EmptyDay に渡すプロパティ。 */
export interface EmptyDayProps {
  /** YYYY-MM-DD */
  date: string;
  /** 「1日を始める（起床）」起床フローを開くコールバック */
  onStartDay: () => void;
}

function getWeekday(date: string): string {
  const idx = new Date(date + "T00:00:00").getDay();
  return WEEKDAY_JP[idx];
}

/**
 * 選択日にデイリーが存在しないときのプレースホルダーエリア。
 * カレンダーアイコン＋メッセージ＋「1日を始める（起床）」ボタンを表示し、
 * いずれのタップも起床フローを発火する（TC-DDB-02, TC-DAC-01）。
 */
export function EmptyDay({ date, onStartDay }: EmptyDayProps): React.ReactElement {
  const weekday = getWeekday(date);
  // "YYYY-MM-DD" → "MM/DD"
  const shortDate = date.slice(5).replace("-", "/");

  return (
    <div className="mt-4 px-4 py-10 text-center">
      <button
        type="button"
        onClick={onStartDay}
        className="block w-full bg-transparent border-none p-0 cursor-pointer mb-5"
      >
        <div className="w-11 h-11 rounded-lg bg-surface-sunken text-text-secondary inline-flex items-center justify-center mb-3.5">
          <IconCalendar size={20} />
        </div>

        <div className="text-base font-medium text-text-primary mb-1">
          {shortDate}（{weekday}）
        </div>

        <div className="text-sm text-text-secondary leading-relaxed">
          この日の記録はまだありません
        </div>
      </button>

      <button
        type="button"
        onClick={onStartDay}
        className="py-2.5 px-5 rounded-pill text-white border-none shadow-accent text-sm font-medium tracking-[.04em] inline-flex items-center gap-1.5"
        style={{
          background: "var(--kind-event-wake, #FFB300)",
        }}
      >
        <KindIcon kindId="wake" size={16} />
        1日を始める（起床）
      </button>
    </div>
  );
}
