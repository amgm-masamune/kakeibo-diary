"use client";
import { useMemo } from "react";
import { useAtom, useSetAtom } from "jotai";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { AppHeader } from "@/components/daily/AppHeader";
import {
  Calendar,
  buildMonthCells,
  buildWeekCells,
  type DayCell,
} from "@/components/daily/Calendar";
import { DailySummary } from "@/components/daily/DailySummary";
import { TimelineView } from "@/components/timeline/TimelineView";
import { TimelineEvent } from "@/components/timeline/TimelineEvent";
import { ActivityDrawer } from "@/components/drawer/ActivityDrawer";
import { Fab } from "@/components/nav/Fab";
import { useDailyDataset } from "@/state/useDaily";
import {
  calendarModeAtom,
  drawerActivityAtom,
  focusedDateAtom,
} from "@/state/ui";
import { durationShort, formatTime, minutesBetween, todayYmd } from "@/lib/formatters";
import { sumAmounts } from "@/lib/domain/payment-aggregation";

export default function DailyPage() {
  const [focusedDate, setFocusedDate] = useAtom(focusedDateAtom);
  const [mode, setMode] = useAtom(calendarModeAtom);
  const setDrawer = useSetAtom(drawerActivityAtom);

  const tags = useLiveQuery(() => db().tags.toArray(), []) ?? [];
  const labels = useLiveQuery(() => db().paymentLabels.toArray(), []) ?? [];
  const tagsById = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);
  const labelsById = useMemo(() => new Map(labels.map((l) => [l.id, l])), [labels]);

  const data = useDailyDataset(focusedDate);

  const dotsByDate = useMemo(() => {
    // Build a date -> [color] map from all activities + projects.
    const m = new Map<string, Set<string>>();
    for (const a of data.allActivities) {
      const ymd = a.startedAt.slice(0, 10);
      if (!m.has(ymd)) m.set(ymd, new Set());
      for (const pid of a.projectIds) {
        const p = data.projectsById.get(pid);
        if (p) m.get(ymd)!.add(p.color);
      }
    }
    return m;
  }, [data.allActivities, data.projectsById]);

  const today = todayYmd();
  const monthAnchor = focusedDate.slice(0, 7) + "-01";
  const cells: DayCell[] = useMemo(() => {
    const dots = (d: string) => [...(dotsByDate.get(d) ?? [])];
    return mode === "month"
      ? buildMonthCells(monthAnchor, today, dots)
      : buildWeekCells(focusedDate, today, dots);
  }, [mode, monthAnchor, today, focusedDate, dotsByDate]);

  const summaryStats = useMemo(() => {
    const daily = data.daily;
    const acts = data.allActivities;
    const total = acts.reduce((s, a) => s + sumAmounts(a.payments), 0);
    const rootCount = data.rootActivities.length;
    const sleepMin = daily?.endedAt
      ? minutesBetween(daily.startedAt, daily.endedAt)
      : 0;
    return {
      activityCount: rootCount,
      totalSpent: total,
      sleepLabel: sleepMin > 0 ? durationShort(sleepMin) : "—",
      wakeLabel: daily ? formatTime(daily.startedAt) : "--:--",
      endLabel: daily?.endedAt ? formatTime(daily.endedAt) : "—",
    };
  }, [data]);

  const title = data.daily?.body
    ? data.daily.body.split("\n")[0]
    : "今日のページ";

  return (
    <div className="pb-24">
      <AppHeader date={focusedDate} />
      <Calendar
        monthAnchor={monthAnchor}
        mode={mode}
        onModeChange={setMode}
        cells={cells}
        selectedDate={focusedDate}
        onSelectDate={setFocusedDate}
      />
      {data.daily && (
        <DailySummary
          title={title}
          note={data.daily.body && data.daily.body.includes("\n") ? data.daily.body.split("\n").slice(1).join("\n") : null}
          wakeLabel={summaryStats.wakeLabel}
          endLabel={summaryStats.endLabel}
          activityCount={summaryStats.activityCount}
          totalSpent={summaryStats.totalSpent}
          sleepLabel={summaryStats.sleepLabel}
          onClick={() => {/* TODO: open daily editor */}}
        />
      )}
      <div className="px-1 mt-4">
        {data.daily && (
          <div className="px-4">
            <TimelineEvent kind="wake" label="起床" time={summaryStats.wakeLabel} />
          </div>
        )}
        <TimelineView
          activities={data.allActivities}
          activityTypesById={data.activityTypesById}
          projectsById={data.projectsById}
          paymentLabelsById={labelsById}
          tagsById={tagsById}
          onSelectActivity={(a) => setDrawer(a)}
        />
        {data.daily?.endedAt && (
          <div className="px-4">
            <TimelineEvent kind="sleep" label="就寝" time={summaryStats.endLabel} />
          </div>
        )}
      </div>
      <Fab href="/activities/new" ariaLabel="アクティビティを追加" />
      <ActivityDrawer
        activityTypesById={data.activityTypesById}
        projectsById={data.projectsById}
        tagsById={tagsById}
        paymentLabelsById={labelsById}
      />
    </div>
  );
}
