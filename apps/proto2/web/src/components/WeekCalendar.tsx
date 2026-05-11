import { useState, useEffect } from "react";
import {
  addWeeks, subWeeks, addMonths, subMonths,
  startOfWeek, startOfMonth, endOfMonth,
  isSameDay, parseISO, format, addDays,
} from "date-fns";
import { ja } from "date-fns/locale";
import { ChevronLeft, ChevronRight, ChevronDown, ChevronUp } from "lucide-react";
import { cn, formatDateParam } from "../lib/utils";

interface Props {
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export function WeekCalendar({ selectedDate, onSelectDate }: Props) {
  const selected = parseISO(selectedDate);
  const today = new Date();
  const [mode, setMode] = useState<"week" | "month">("week");
  const [weekStart, setWeekStart] = useState(() =>
    startOfWeek(selected, { weekStartsOn: 1 })
  );
  const [monthDate, setMonthDate] = useState(
    () => new Date(selected.getFullYear(), selected.getMonth(), 1)
  );

  useEffect(() => {
    const s = parseISO(selectedDate);
    const weekEnd = addDays(weekStart, 6);
    if (s < weekStart || s > weekEnd) {
      setWeekStart(startOfWeek(s, { weekStartsOn: 1 }));
    }
  }, [selectedDate]);

  if (mode === "week") {
    const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
    return (
      <div className="bg-white border-b px-3 pb-1 pt-2">
        <div className="flex items-center mb-1">
          <button
            onClick={() => setWeekStart((w) => subWeeks(w, 1))}
            className="p-1 text-gray-400 hover:text-gray-700"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="flex-1 text-center text-xs text-gray-500">
            {format(weekStart, "yyyy年M月", { locale: ja })}
          </span>
          <button
            onClick={() => setWeekStart((w) => addWeeks(w, 1))}
            className="p-1 text-gray-400 hover:text-gray-700"
          >
            <ChevronRight size={16} />
          </button>
        </div>
        <div className="flex justify-between">
          {days.map((day) => {
            const isSelected = isSameDay(day, selected);
            const isToday = isSameDay(day, today);
            return (
              <button
                key={formatDateParam(day)}
                onClick={() => onSelectDate(formatDateParam(day))}
                className={cn(
                  "flex flex-col items-center w-10 py-1 rounded-lg transition-colors",
                  isSelected ? "bg-blue-600 text-white" : "hover:bg-gray-100"
                )}
              >
                <span
                  className={cn(
                    "text-xs leading-4",
                    isSelected
                      ? "text-blue-100"
                      : isToday
                      ? "text-blue-600 font-bold"
                      : "text-gray-400"
                  )}
                >
                  {format(day, "E", { locale: ja })}
                </span>
                <span
                  className={cn(
                    "text-sm font-medium leading-5",
                    !isSelected && isToday ? "text-blue-600" : ""
                  )}
                >
                  {format(day, "d")}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex justify-center mt-0.5">
          <button
            onClick={() => {
              setMonthDate(new Date(selected.getFullYear(), selected.getMonth(), 1));
              setMode("month");
            }}
            className="text-gray-300 p-0.5 hover:text-gray-500"
          >
            <ChevronDown size={14} />
          </button>
        </div>
      </div>
    );
  }

  // Month view
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstDay = startOfMonth(monthDate);
  const startPad = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = endOfMonth(monthDate).getDate();
  const cells: (Date | null)[] = [
    ...Array<null>(startPad).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="bg-white border-b px-3 pb-2 pt-2">
      <div className="flex items-center mb-2">
        <button
          onClick={() => setMonthDate((m) => subMonths(m, 1))}
          className="p-1 text-gray-400 hover:text-gray-700"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="flex-1 text-center text-sm font-medium">
          {format(monthDate, "yyyy年M月", { locale: ja })}
        </span>
        <button
          onClick={() => setMonthDate((m) => addMonths(m, 1))}
          className="p-1 text-gray-400 hover:text-gray-700"
        >
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center mb-1">
        {["月", "火", "水", "木", "金", "土", "日"].map((d) => (
          <span key={d} className="text-xs text-gray-400 py-0.5">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((day, i) => {
          if (!day) return <div key={`e-${i}`} className="h-8" />;
          const isSelected = isSameDay(day, selected);
          const isToday = isSameDay(day, today);
          return (
            <button
              key={formatDateParam(day)}
              onClick={() => onSelectDate(formatDateParam(day))}
              className={cn(
                "flex items-center justify-center h-8 w-8 mx-auto rounded-full text-sm transition-colors",
                isSelected
                  ? "bg-blue-600 text-white"
                  : isToday
                  ? "text-blue-600 font-bold hover:bg-blue-50"
                  : "hover:bg-gray-100"
              )}
            >
              {day.getDate()}
            </button>
          );
        })}
      </div>
      <div className="flex justify-center mt-1">
        <button
          onClick={() => {
            setWeekStart(startOfWeek(selected, { weekStartsOn: 1 }));
            setMode("week");
          }}
          className="text-gray-300 p-0.5 hover:text-gray-500"
        >
          <ChevronUp size={14} />
        </button>
      </div>
    </div>
  );
}
