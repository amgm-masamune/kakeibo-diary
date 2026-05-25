"use client";
import { IconButton } from "@/components/ui/IconButton";

export interface AppHeaderProps {
  /** ISO YYYY-MM-DD for the displayed date. */
  date: string;
  /** Optional callbacks for the trailing icons. */
  onSearch?: () => void;
  onGraph?: () => void;
}

const EN_DOW = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const EN_MONTH = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
const JP_DOW = ["日", "月", "火", "水", "木", "金", "土"];

export function AppHeader({ date, onSearch, onGraph }: AppHeaderProps) {
  const d = new Date(date + "T00:00:00");
  const dow = EN_DOW[d.getDay()];
  const monthEn = EN_MONTH[d.getMonth()];
  const day = d.getDate().toString().padStart(2, "0");
  const dowJp = JP_DOW[d.getDay()];

  return (
    <header className="px-5 pt-5 pb-3 flex items-start justify-between">
      <div>
        <div className="font-en text-[11px] tracking-[0.15em] font-semibold text-ink-3">
          {dow} · {monthEn} {d.getDate()}, {d.getFullYear()}
        </div>
        <div className="mt-0.5 flex items-baseline gap-2">
          <div className="font-display text-[34px] leading-none font-semibold text-ink-1">
            {monthEn} {day}
          </div>
          <div className="text-body-md text-ink-3">{dowJp}曜日</div>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <IconButton name="search" ariaLabel="検索" onClick={onSearch} />
        <IconButton name="graph" ariaLabel="グラフ" onClick={onGraph} />
      </div>
    </header>
  );
}
