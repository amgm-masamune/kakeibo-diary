import type React from "react";
import { IconChevDown } from "@/components/icons/icon";

/** MonthHero に渡すプロパティ。 */
export interface MonthHeroProps {
  year: number;
  /** 1〜12 */
  month: number;
  activityCount: number;
  totalSpent: number;
  isExpanded: boolean;
  onToggle: () => void;
}

/**
 * 月タイトルと月次集計（件数・支払い合計）を表示するヒーローヘッダー。
 * 展開トグルボタンで月カレンダーの表示切り替えを操作する。
 */
export function MonthHero({
  year,
  month,
  activityCount,
  totalSpent,
  isExpanded,
  onToggle,
}: MonthHeroProps): React.ReactElement {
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

        <button
          type="button"
          onClick={onToggle}
          aria-label={isExpanded ? "月カレンダーを閉じる" : "月カレンダーを開く"}
          aria-expanded={isExpanded}
          className="w-7 h-7 rounded-pill border border-border bg-surface text-text-secondary inline-flex items-center justify-center shrink-0"
        >
          <span
            className="inline-flex transition-transform duration-[var(--duration-base)] ease-[var(--ease-out)]"
            style={{ transform: isExpanded ? "rotate(180deg)" : "none" }}
          >
            <IconChevDown size={14} />
          </span>
        </button>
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
