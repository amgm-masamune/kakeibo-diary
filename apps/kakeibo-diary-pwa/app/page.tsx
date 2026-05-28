"use client";
import { useMemo } from "react";
import { useAtom, useSetAtom } from "jotai";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { MonthHero } from "@/components/daily/month-hero";
import { WeekStrip } from "@/components/daily/week-strip";
import { MonthCalendar } from "@/components/daily/month-calendar";
import { DailySummary } from "@/components/daily/daily-summary";
import { EmptyDay } from "@/components/daily/empty-day";
import { Timeline } from "@/components/timeline/timeline";
import { ActivityDrawer } from "@/components/drawer/activity-drawer";
import { CreateSheet } from "@/components/drawer/create-sheet";
import { Fab } from "@/components/nav/fab";
import { useDailyDataset } from "@/state/useDaily";

import { calendarModeAtom, createSheetOpenAtom, drawerActivityAtom, focusedDateAtom } from "@/state/ui";
import { todayYmd } from "@/lib/formatters";
import { sumAmounts } from "@/lib/domain/payment-aggregation";
import type { WeekDay } from "@/components/daily/week-strip";

const WEEKDAY_JP = ["日", "月", "火", "水", "木", "金", "土"] as const;

function getWeekDates(focusedDate: string): string[] {
  const d = new Date(focusedDate + "T00:00:00");
  const sun = new Date(d);
  sun.setDate(d.getDate() - d.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(sun);
    day.setDate(sun.getDate() + i);
    return day.toISOString().slice(0, 10);
  });
}

export default function DailyPage() {
  const [focusedDate, setFocusedDate] = useAtom(focusedDateAtom);
  const [calMode, setCalMode] = useAtom(calendarModeAtom);
  const setDrawer = useSetAtom(drawerActivityAtom);
  const setCreateSheet = useSetAtom(createSheetOpenAtom);

  const today = todayYmd();
  const data = useDailyDataset(focusedDate);

  const year = Number(focusedDate.slice(0, 4));
  const month = Number(focusedDate.slice(5, 7));

  const allActivitiesRaw = useLiveQuery(() => db().activities.toArray(), []) ?? [];
  const activityTypes = useLiveQuery(() => db().activityTypes.toArray(), []) ?? [];
  const labels = useLiveQuery(() => db().paymentLabels.toArray(), []) ?? [];
  const labelsById = useMemo(() => new Map(labels.map((l) => [l.id, l])), [labels]);

  // Project-color dots by date (for WeekStrip / MonthCalendar)
  const dotsByDate = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const a of allActivitiesRaw) {
      const ymd = a.startedAt.slice(0, 10);
      if (!m.has(ymd)) m.set(ymd, []);
      for (const pid of a.projectIds) {
        const p = data.projectsById.get(pid);
        if (p && !m.get(ymd)!.includes(p.color)) {
          m.get(ymd)!.push(p.color);
        }
      }
    }
    return m;
  }, [allActivitiesRaw, data.projectsById]);

  const weekDays = useMemo<WeekDay[]>(() => {
    return getWeekDates(focusedDate).map((date) => ({
      date,
      day: Number(date.slice(-2)),
      weekday: WEEKDAY_JP[new Date(date + "T00:00:00").getDay()],
      dotColors: dotsByDate.get(date) ?? [],
      isToday: date === today,
    }));
  }, [focusedDate, today, dotsByDate]);

  const dotCountByDay = useMemo(() => {
    const counts: Record<number, number> = {};
    const prefix = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
    for (const [date, colors] of dotsByDate) {
      if (date.startsWith(prefix)) {
        counts[Number(date.slice(-2))] = colors.length;
      }
    }
    return counts;
  }, [year, month, dotsByDate]);

  const monthPrefix = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;

  const monthActivityCount = useMemo(
    () => allActivitiesRaw.filter((a) => a.startedAt.startsWith(monthPrefix)).length,
    [allActivitiesRaw, monthPrefix],
  );

  const monthTotalSpent = useMemo(
    () =>
      allActivitiesRaw
        .filter((a) => a.startedAt.startsWith(monthPrefix))
        .reduce((s, a) => s + sumAmounts(a.payments), 0),
    [allActivitiesRaw, monthPrefix],
  );

  const dailyTotalSpent = useMemo(
    () => data.allActivities.reduce((s, a) => s + sumAmounts(a.payments), 0),
    [data.allActivities],
  );

  function handleCreate(): void {
    setCreateSheet(true);
  }

  return (
    <div className="pb-24">
      {/* ヘッダーカード — MonthHero + カレンダー + DailySummary */}
      <div
        style={{
          margin: "18px 14px",
          background: "rgba(255,255,255,0.96)",
          borderRadius: 22,
          boxShadow: "var(--shadow-card)",
          border: "1px solid rgba(255,255,255,.7)",
          overflow: "hidden",
          backdropFilter: "blur(4px)",
        }}
      >
        <MonthHero
          year={year}
          month={month}
          activityCount={monthActivityCount}
          totalSpent={monthTotalSpent}
          isExpanded={calMode === "month"}
          onToggle={() => setCalMode((m) => (m === "month" ? "week" : "month"))}
        />

        {calMode === "month" ? (
          <MonthCalendar
            year={year}
            month={month}
            selectedDate={focusedDate}
            today={today}
            dotCountByDay={dotCountByDay}
            onSelect={setFocusedDate}
          />
        ) : (
          <WeekStrip
            days={weekDays}
            selectedDate={focusedDate}
            onSelect={setFocusedDate}
          />
        )}

        {data.daily && (
          <div style={{ borderTop: "1px solid var(--border)" }}>
            <DailySummary
              daily={data.daily}
              totalSpent={dailyTotalSpent}
              activityCount={data.allActivities.length}
            />
          </div>
        )}
      </div>

      {/* タイムライン or エンプティステート */}
      <div className="px-1 mt-2">
        {data.allActivities.length > 0 ? (
          <Timeline
            activities={data.allActivities}
            daily={data.daily}
            dateKey={focusedDate}
            activityTypesById={data.activityTypesById}
            projectsById={data.projectsById}
            paymentLabelsById={labelsById}
            onSelectActivity={setDrawer}
          />
        ) : (
          <EmptyDay date={focusedDate} onCreate={handleCreate} />
        )}
      </div>

      <Fab hasData={data.allActivities.length > 0} />

      <CreateSheet
        projectsById={data.projectsById}
        activityTypes={activityTypes}
      />

      <ActivityDrawer
        activityTypesById={data.activityTypesById}
        projectsById={data.projectsById}
        paymentLabelsById={labelsById}
      />
    </div>
  );
}
