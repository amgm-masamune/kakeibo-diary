import type React from "react";
import { IconChevDown, IconChevLeft, IconChevRight } from "@/components/icons/Icon";
import type { CalendarMode } from "@/state/ui";

/** MonthHero に渡すプロパティ。 */
export interface MonthHeroProps {
  year: number;
  /** 1〜12 */
  month: number;
  activityCount: number;
  totalSpent: number;
  /** 現在のカレンダー表示モード。前/次ナビの矢印向きを決める。 */
  mode: CalendarMode;
  /** 前の週／月へ移動する。 */
  onPrev: () => void;
  /** 次の週／月へ移動する。 */
  onNext: () => void;
  /** 「今日」へ移動する。 */
  onToday: () => void;
}

const navButtonClass =
  "w-7 h-7 rounded-pill border border-border bg-surface text-text-secondary inline-flex items-center justify-center shrink-0";

/**
 * 月タイトルと月次集計（件数・支払い合計）を表示するヒーローヘッダー。
 * 右上に前/次ナビ（週モードは左右・月モードは上下）と「今日」ボタンを並べる。
 */
export function MonthHero({
  year,
  month,
  activityCount,
  totalSpent,
  mode,
  onPrev,
  onNext,
  onToday,
}: MonthHeroProps): React.ReactElement {
  const isWeek = mode === "week";
  const prevLabel = isWeek ? "前の週" : "前の月";
  const nextLabel = isWeek ? "次の週" : "次の月";

  return (
    <div className="px-5 pt-3.5 pb-2 relative">
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-1.5">
          <h1 className="m-0 leading-none text-2xl font-medium text-text-primary">
            {year}
            <span className="text-text-tertiary text-sm mx-1.5">·</span>
            {String(month).padStart(2, "0")}
            <span className="text-sm text-text-secondary ml-1">月</span>
          </h1>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPrev}
            aria-label={prevLabel}
            className={navButtonClass}
          >
            {isWeek ? (
              <IconChevLeft size={14} />
            ) : (
              <span className="inline-flex rotate-180">
                <IconChevDown size={14} />
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label={nextLabel}
            className={navButtonClass}
          >
            {isWeek ? <IconChevRight size={14} /> : <IconChevDown size={14} />}
          </button>
          <button
            type="button"
            onClick={onToday}
            aria-label="今日へ移動"
            className="h-7 px-2.5 rounded-pill border border-border bg-surface text-text-secondary inline-flex items-center justify-center shrink-0 text-xs font-medium"
          >
            今日
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-1 text-xs text-text-secondary">
        <span>
          <span className="text-text-primary font-medium">{activityCount}</span>{" "}
          件
        </span>
        <span className="text-text-tertiary">·</span>
        <span>
          ¥<span className="text-accent-700 font-medium">{totalSpent.toLocaleString()}</span>
        </span>
      </div>
    </div>
  );
}
