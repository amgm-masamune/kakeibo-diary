import type React from "react";
import { KindIcon } from "@/components/icons/Icon";
import type { ResolvedDaily } from "@/lib/domain/types";
import { formatTime } from "@/lib/formatters";

const WEEKDAY_JP = ["日", "月", "火", "水", "木", "金", "土"] as const;

/** DailySummary に渡すプロパティ。 */
export interface DailySummaryProps {
  daily: ResolvedDaily;
  totalSpent: number;
  activityCount: number;
  /** デイリードロワー（日記・睡眠編集）を開くコールバック */
  onOpenDailyDrawer: () => void;
}

/** body テキストの最初の行をタイトルバッジ、残りを本文として分割する。 */
function parseBody(body: string | null): {
  titleBadge: string | null;
  bodyText: string | null;
} {
  if (!body) return { titleBadge: null, bodyText: null };
  const lines = body.split("\n");
  const first = lines[0].trim();
  const rest = lines.slice(1).join("\n").trim();
  return {
    titleBadge: first.length > 0 ? first : null,
    bodyText: rest.length > 0 ? rest : null,
  };
}

/**
 * 選択日のサマリーセクション。
 * 日付・曜日・ダイアリータイトル・本文・起床就寝時刻・支払い合計を表示する。
 */
export function DailySummary({
  daily,
  totalSpent,
  activityCount,
  onOpenDailyDrawer,
}: DailySummaryProps): React.ReactElement {
  const dayNumber = Number(daily.date.slice(-2));
  const weekdayIndex = new Date(daily.date + "T00:00:00").getDay();
  const weekday = WEEKDAY_JP[weekdayIndex];

  const { titleBadge, bodyText } = parseBody(daily.body);

  const wakeTime = formatTime(daily.startedAt);
  const sleepTime = daily.endedAt ? formatTime(daily.endedAt) : null;

  return (
    <section className="px-5 pt-2 pb-4">
      {/* 日付行 */}
      <div className="flex items-end flex-wrap gap-3.5">
        <h2
          className="m-0 leading-none text-5xl font-light tracking-[-0.02em]"
          style={{ fontFeatureSettings: '"tnum" 1' }}
        >
          {dayNumber}
        </h2>

        <div className="flex flex-col gap-0.5 mb-1.5">
          <span
            className="text-xs font-medium tracking-[.06em]"
            style={{ color: "#C44A3B" }}
          >
            {weekday}曜日
          </span>
          <span className="text-xs text-text-tertiary">
            {daily.date}
          </span>
        </div>

        {titleBadge !== null && (
          <span className="ml-auto mb-2 text-xs font-medium text-accent-700 bg-accent-50 py-0.5 px-2.5 rounded-pill whitespace-nowrap max-w-[50%] overflow-hidden text-ellipsis">
            {titleBadge}
          </span>
        )}
      </div>

      {/* 本文（クリックでドロワーを開く） */}
      {bodyText !== null && (
        <button
          type="button"
          onClick={onOpenDailyDrawer}
          className="my-3 text-sm leading-loose text-text-primary whitespace-pre-wrap text-left w-full bg-transparent border-none p-0 cursor-pointer"
        >
          {bodyText}
        </button>
      )}

      {/* 起床・就寝・支出割合（クリックでドロワーを開く） */}
      <button
        type="button"
        onClick={onOpenDailyDrawer}
        className="flex items-center flex-wrap gap-2.5 text-xs pt-2 border-t border-dashed border-border w-full bg-transparent border-b-0 border-l-0 border-r-0 p-0 cursor-pointer"
      >
        <span
          className="flex items-center gap-1"
          style={{ color: "var(--kind-event-wake)" }}
        >
          <KindIcon kindId="wake" size={14} />
          <span className="text-text-primary font-medium">{wakeTime}</span>
          <span className="text-text-secondary">起床</span>
        </span>

        <span className="text-text-tertiary">→</span>

        <span
          className="flex items-center gap-1"
          style={{ color: "var(--kind-event-sleep)" }}
        >
          <KindIcon kindId="sleep" size={14} />
          {sleepTime !== null ? (
            <>
              <span className="text-text-primary font-medium">{sleepTime}</span>
              <span className="text-text-secondary">就寝</span>
            </>
          ) : (
            <span className="text-text-tertiary italic">就寝未記録</span>
          )}
        </span>

        <span className="text-text-tertiary">·</span>

        <span className="text-text-secondary">
          支出割合
          <span className="ml-1 text-accent-700 font-medium">
            ¥{totalSpent.toLocaleString()}
          </span>
        </span>
      </button>
    </section>
  );
}
