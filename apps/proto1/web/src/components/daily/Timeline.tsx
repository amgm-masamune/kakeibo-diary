import { useMemo } from "react";
import { formatTime } from "@/lib/utils";
import { TimelineItem } from "./TimelineItem";
import type { DailyRecord } from "@/lib/types";

const HOUR_HEIGHT_PX = 80;

interface TimelineProps {
  daily: DailyRecord;
  onActivityClick: (id: string) => void;
}

export function Timeline({ daily, onActivityClick }: TimelineProps) {
  const startHour = useMemo(() => {
    if (!daily.startAt) return 6;
    return new Date(daily.startAt).getHours();
  }, [daily.startAt]);

  const endHour = useMemo(() => {
    if (daily.endAt) return Math.min(new Date(daily.endAt).getHours() + 1, 24);
    return 24;
  }, [daily.endAt]);

  const totalHours = endHour - startHour;

  function getTopPx(dateTime: Date | string): number {
    const d = new Date(dateTime);
    const minutes = d.getHours() * 60 + d.getMinutes();
    const startMinutes = startHour * 60;
    return Math.max(0, ((minutes - startMinutes) / 60) * HOUR_HEIGHT_PX);
  }

  function getHeightPx(startAt: Date | string, endAt?: Date | string | null): number {
    if (!endAt) return HOUR_HEIGHT_PX; // default 1 hour
    const start = new Date(startAt).getTime();
    const end = new Date(endAt).getTime();
    const minutes = Math.max(0, (end - start) / 60000);
    return Math.max(40, (minutes / 60) * HOUR_HEIGHT_PX);
  }

  const hours = Array.from({ length: totalHours }, (_, i) => startHour + i);

  const activities = daily.ownedActivities;

  return (
    <div className="relative px-0" style={{ minHeight: `${totalHours * HOUR_HEIGHT_PX + 40}px` }}>
      {/* Hour markers */}
      {hours.map((hour, i) => (
        <div
          key={hour}
          className="absolute left-0 right-0 flex items-start"
          style={{ top: `${i * HOUR_HEIGHT_PX}px`, height: `${HOUR_HEIGHT_PX}px` }}
        >
          <div className="w-14 text-right pr-2 pt-0.5">
            <span className="text-xs text-muted-foreground">{String(hour).padStart(2, "0")}:00</span>
          </div>
          <div className="flex-1 border-t border-border mt-2" />
        </div>
      ))}

      {/* Activities */}
      {activities.map((activity) => {
        if (!activity.startAt) return null;
        const top = getTopPx(activity.startAt);
        const height = getHeightPx(activity.startAt, activity.endAt);

        return (
          <div
            key={activity.id}
            className="absolute"
            style={{
              top: `${top}px`,
              left: "60px",
              right: "12px",
              height: `${height}px`,
              minHeight: "40px",
            }}
          >
            <TimelineItem activity={activity} onClick={() => onActivityClick(activity.id)} />
          </div>
        );
      })}
    </div>
  );
}
