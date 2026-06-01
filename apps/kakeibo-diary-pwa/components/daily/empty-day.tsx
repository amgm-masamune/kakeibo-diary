import type React from "react";
import { IconCalendar, KindIcon } from "@/components/icons/Icon";

const WEEKDAY_JP = ["日", "月", "火", "水", "木", "金", "土"] as const;

/** EmptyDay に渡すプロパティ。 */
export interface EmptyDayProps {
  /** YYYY-MM-DD */
  date: string;
  /** 「1日を始める（起床）」起床フローを開くコールバック */
  onStartDay: () => void;
}

function parseDateParts(date: string): { dayNumber: number; weekday: string; shortDate: string } {
  const dayNumber = Number(date.slice(-2));
  const weekdayIndex = new Date(date + "T00:00:00").getDay();
  const weekday = WEEKDAY_JP[weekdayIndex];
  const shortDate = date.slice(5).replace("-", "/");
  return { dayNumber, weekday, shortDate };
}

/** 日付（大きめ）ヘッダー — DailySummary と同じスタイル。 */
function DateHeader({ date }: { date: string }): React.ReactElement {
  const { dayNumber, weekday } = parseDateParts(date);
  return (
    <div className="flex items-end flex-wrap gap-3.5">
      <h2
        className="m-0 leading-none text-5xl font-light tracking-[-0.02em]"
        style={{ fontFeatureSettings: '"tnum" 1' }}
      >
        {dayNumber}
      </h2>
      <div className="flex flex-col gap-0.5 mb-1.5">
        <span className="text-xs font-medium tracking-[.06em]" style={{ color: "#C44A3B" }}>
          {weekday}曜日
        </span>
        <span className="text-xs text-text-tertiary">{date}</span>
      </div>
    </div>
  );
}

/** 起床・就寝・支出合計（デイリーなし時は --:-- / ¥0 固定表示）。 */
function EmptyStats(): React.ReactElement {
  return (
    <div className="flex items-center flex-wrap gap-2.5 text-xs pt-2 border-t border-dashed border-border w-full">
      <span className="flex items-center gap-1" style={{ color: "var(--kind-event-wake)" }}>
        <KindIcon kindId="wake" size={14} />
        <span className="text-text-tertiary italic">--:--</span>
        <span className="text-text-secondary">起床</span>
      </span>

      <span className="text-text-tertiary">→</span>

      <span className="flex items-center gap-1" style={{ color: "var(--kind-event-sleep)" }}>
        <KindIcon kindId="sleep" size={14} />
        <span className="text-text-tertiary italic">--:--</span>
        <span className="text-text-secondary">就寝</span>
      </span>

      <span className="text-text-tertiary">·</span>

      <span className="text-text-secondary">
        支出合計
        <span className="ml-1 text-accent-700 font-medium">¥0</span>
      </span>
    </div>
  );
}

/**
 * 選択日にデイリーが存在しないときのプレースホルダーエリア。
 * 日付（大きめ）・カレンダーアイコン＋メッセージ＋「1日を始める（起床）」ボタン・
 * 起床就寝時刻（--:--）・支出合計（¥0）を表示する。
 * カレンダーアイコン・メッセージ・ボタンのいずれのタップも起床フローを発火する（TC-DDB-02, TC-DAC-01）。
 */
export function EmptyDay({ date, onStartDay }: EmptyDayProps): React.ReactElement {
  const { shortDate, weekday } = parseDateParts(date);

  return (
    <section className="px-5 pt-2 pb-4">
      <DateHeader date={date} />

      <div className="mt-4 text-center">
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
          style={{ background: "var(--kind-event-wake, #FFB300)" }}
        >
          <KindIcon kindId="wake" size={16} />
          1日を始める（起床）
        </button>
      </div>

      <div className="mt-3">
        <EmptyStats />
      </div>
    </section>
  );
}
