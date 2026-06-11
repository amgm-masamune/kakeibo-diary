"use client";

import type React from "react";
import { useAtom } from "jotai";
import { weekStartDayAtom } from "@/state/ui";
import type { WeekStartDay } from "@/lib/domain/calendar";

/** 選択肢（要件: 金・土・日・月）。 */
const OPTIONS: readonly { value: WeekStartDay; label: string }[] = [
  { value: 5, label: "金曜" },
  { value: 6, label: "土曜" },
  { value: 0, label: "日曜" },
  { value: 1, label: "月曜" },
] as const;

/**
 * 週の開始曜日の設定 UI。
 * 金・土・日・月から選択し、週カレンダー・月カレンダー両方の週起点に反映する。
 */
export function WeekStartSetting(): React.ReactElement {
  const [weekStart, setWeekStart] = useAtom(weekStartDayAtom);

  return (
    <div className="px-4 py-4 space-y-3">
      <h2 className="text-sm font-semibold text-text-secondary tracking-wide uppercase">
        週の開始曜日
      </h2>
      <p className="text-xs text-text-secondary">
        週カレンダー・月カレンダーの週の始まりを揃えます。
      </p>

      <div className="flex gap-2">
        {OPTIONS.map((opt) => {
          const selected = weekStart === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={selected}
              onClick={() => setWeekStart(opt.value)}
              className={
                selected
                  ? "flex-1 rounded-md border border-accent-500 bg-accent-50 px-2 py-2 text-sm font-medium text-accent-700"
                  : "flex-1 rounded-md border border-border bg-surface px-2 py-2 text-sm text-text-primary"
              }
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
