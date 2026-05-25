"use client";
import { useMemo } from "react";
import clsx from "clsx";
import { Icon } from "@/components/icons/Icon";
import type { CalendarMode } from "@/state/ui";

export interface DayCell {
  /** ISO YYYY-MM-DD; null = empty pad cell. */
  date: string | null;
  /** Day of month for non-pad cells. */
  day?: number;
  isToday?: boolean;
  /** True when the cell belongs to a neighboring month (used in week view). */
  muted?: boolean;
  /** Up to ~3 dots indicating the projects active that day. */
  dots?: string[];
}

export interface CalendarProps {
  /** "YYYY-MM-01" of the month to render. */
  monthAnchor: string;
  mode: CalendarMode;
  onModeChange: (m: CalendarMode) => void;
  /** Pre-computed cells for the chosen mode. The grid is always 7 wide; week
   *  mode passes 7 cells, month mode passes 6 * 7 = 42 (with pads). */
  cells: DayCell[];
  /** Selected day for highlight & week-mode pivot. */
  selectedDate: string;
  onSelectDate?: (date: string) => void;
}

const DOW_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

export function Calendar({ monthAnchor, mode, onModeChange, cells, selectedDate, onSelectDate }: CalendarProps) {
  const monthLabel = useMemo(() => {
    const d = new Date(monthAnchor + "T00:00:00");
    const months = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
    return `${months[d.getMonth()]} ${d.getFullYear()}`;
  }, [monthAnchor]);

  const isMonth = mode === "month";

  return (
    <section className="px-4 mt-2">
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="font-en text-[12px] tracking-[0.16em] font-semibold text-ink-3">{monthLabel}</span>
        <button
          type="button"
          onClick={() => onModeChange(isMonth ? "week" : "month")}
          className="font-en text-[10px] tracking-[0.18em] font-bold text-ink-3 inline-flex items-center gap-1 px-2 py-1 rounded-pill hover:bg-surface-2"
        >
          {isMonth ? "MONTH" : "WEEK"}
          <Icon name="chev-down" size={11} style={{ transform: isMonth ? "rotate(180deg)" : "none" }} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-y-1 px-1">
        {DOW_LABELS.map((d, i) => (
          <div
            key={i}
            className={clsx(
              "text-center font-en text-[10px] tracking-[0.12em] font-bold",
              i === 0 ? "text-[#C26B6B]" : i === 6 ? "text-[#5681C2]" : "text-ink-4",
            )}
          >
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1 px-1 mt-1">
        {cells.map((c, i) => (
          <CellView
            key={i}
            cell={c}
            selected={c.date === selectedDate}
            onClick={() => c.date && onSelectDate?.(c.date)}
          />
        ))}
      </div>
    </section>
  );
}

function CellView({ cell, selected, onClick }: { cell: DayCell; selected: boolean; onClick: () => void }) {
  if (!cell.date) return <div aria-hidden className="h-8" />;
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "h-8 flex flex-col items-center justify-center rounded-md text-[13px] font-en font-semibold",
        cell.muted ? "text-ink-4" : "text-ink-2",
        selected && "bg-ink-1 text-surface",
        !selected && cell.isToday && "bg-surface-2",
      )}
    >
      <span>{cell.day}</span>
      {cell.dots && cell.dots.length > 0 && !selected && (
        <span className="mt-[1px] flex gap-[2px]">
          {cell.dots.slice(0, 3).map((color, idx) => (
            <span key={idx} className="block w-[3px] h-[3px] rounded-full" style={{ background: color }} />
          ))}
        </span>
      )}
    </button>
  );
}

// ---- helpers ----------------------------------------------------------

/**
 * Build month-view cells for a given monthAnchor (YYYY-MM-01). Optional
 * `dotsForDate` callback returns an array of colors per date to indicate
 * activity density.
 */
export function buildMonthCells(
  monthAnchor: string,
  todayDate: string,
  dotsForDate: (date: string) => string[] = () => [],
): DayCell[] {
  const anchor = new Date(monthAnchor + "T00:00:00");
  const year = anchor.getFullYear();
  const month = anchor.getMonth();
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: DayCell[] = [];
  for (let i = 0; i < firstDow; i++) cells.push({ date: null });
  for (let d = 1; d <= daysInMonth; d++) {
    const date = `${year}-${(month + 1).toString().padStart(2, "0")}-${d.toString().padStart(2, "0")}`;
    cells.push({
      date,
      day: d,
      isToday: date === todayDate,
      dots: dotsForDate(date),
    });
  }
  while (cells.length % 7 !== 0) cells.push({ date: null });
  return cells;
}

/** Build a 7-cell week view centered on `selectedDate` (Sun .. Sat). */
export function buildWeekCells(
  selectedDate: string,
  todayDate: string,
  dotsForDate: (date: string) => string[] = () => [],
): DayCell[] {
  const sel = new Date(selectedDate + "T00:00:00");
  const sun = new Date(sel);
  sun.setDate(sel.getDate() - sel.getDay());
  const out: DayCell[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(sun);
    d.setDate(sun.getDate() + i);
    const date = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}-${d.getDate().toString().padStart(2, "0")}`;
    out.push({
      date,
      day: d.getDate(),
      isToday: date === todayDate,
      muted: d.getMonth() !== sel.getMonth(),
      dots: dotsForDate(date),
    });
  }
  return out;
}
