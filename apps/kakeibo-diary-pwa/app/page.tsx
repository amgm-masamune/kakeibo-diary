"use client";
import { useMemo } from "react";
import { useAtom, useSetAtom } from "jotai";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { completeActivity } from "@/lib/db/activities";
import { KindIcon } from "@/components/icons/Icon";
import { MonthHero } from "@/components/daily/month-hero";
import { WeekStrip } from "@/components/daily/week-strip";
import { MonthCalendar } from "@/components/daily/month-calendar";
import { DailySummary } from "@/components/daily/daily-summary";
import { EmptyDay } from "@/components/daily/empty-day";
import { DailyDrawer } from "@/components/daily/daily-drawer";
import { Timeline } from "@/components/timeline/timeline";
import { ActivityDrawer } from "@/components/drawer/activity-drawer";
import { CreateSheet } from "@/components/drawer/create-sheet";
import { Fab } from "@/components/nav/Fab";
import { useDailyDataset } from "@/state/useDaily";

import {
  calendarModeAtom,
  createSheetOpenAtom,
  drawerActivityAtom,
  focusedDateAtom,
  dailyDrawerOpenAtom,
} from "@/state/ui";
import { todayYmd } from "@/lib/formatters";
import { sumAmounts } from "@/lib/domain/payment-aggregation";
import { newDailyId, newDailySeparatorId } from "@/lib/domain/ids";
import type { WeekDay } from "@/components/daily/week-strip";
import type { Activity, ActivityId, Daily, DailySeparator } from "@/lib/domain/types";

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
  const [dailyDrawerOpen, setDailyDrawerOpen] = useAtom(dailyDrawerOpenAtom);

  const today = todayYmd();
  const data = useDailyDataset(focusedDate);

  const year = Number(focusedDate.slice(0, 4));
  const month = Number(focusedDate.slice(5, 7));

  const allActivitiesRaw = useLiveQuery(() => db().activities.toArray(), []) ?? [];
  const activityTypes = useLiveQuery(() => db().activityTypes.toArray(), []) ?? [];
  const labels = useLiveQuery(() => db().paymentLabels.toArray(), []) ?? [];
  const labelsById = useMemo(() => new Map(labels.map((l) => [l.id, l])), [labels]);

  // 現デイリーの境界睡眠アクティビティを取得する
  const sleepPrevId = data.daily?.startBoundary.kind === "wake"
    ? data.daily.startBoundary.refId
    : null;
  const sleepNextId = data.daily?.endBoundary?.kind === "wake"
    ? data.daily.endBoundary.refId
    : null;

  const boundaryActivities = useLiveQuery(
    async () => {
      const ids = ([sleepPrevId, sleepNextId] as (string | null)[]).filter(Boolean) as string[];
      if (ids.length === 0) return [] as Activity[];
      return db().activities.where("id").anyOf(ids).toArray();
    },
    [sleepPrevId, sleepNextId],
  ) ?? [] as Activity[];

  const sleepPrev = useMemo<Activity | null>(
    () => boundaryActivities.find((a) => a.id === sleepPrevId) ?? null,
    [boundaryActivities, sleepPrevId],
  );
  const sleepNext = useMemo<Activity | null>(
    () => boundaryActivities.find((a) => a.id === sleepNextId) ?? null,
    [boundaryActivities, sleepNextId],
  );

  // 前日の睡眠が未完了（endedAt === null）かを検出
  // デイリーの startBoundary.kind === "wake" は起床が記録済みであることを示すため除外する
  const sleepTypeIds = useMemo(() => {
    const ids = new Set<string>();
    for (const [id, type] of data.activityTypesById) {
      if (type.isSleep) ids.add(id);
    }
    return ids;
  }, [data.activityTypesById]);

  const ongoingSleep = useMemo<Activity | null>(() => {
    // data.daily が未ロード、または起床が記録済み（startBoundary.kind==="wake"）なら不要
    if (!data.daily || data.daily.startBoundary.kind === "wake") return null;
    return (
      allActivitiesRaw.find(
        (a) =>
          a.typeId !== null &&
          sleepTypeIds.has(a.typeId) &&
          a.endedAt === null &&
          a.startedAt.slice(0, 10) < focusedDate,
      ) ?? null
    );
  }, [allActivitiesRaw, sleepTypeIds, focusedDate, data.daily]);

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

  /** デイリードロワーを開く。デイリーが存在しない場合はセパレータ境界で作成する。 */
  async function handleOpenDailyDrawer(): Promise<void> {
    if (!data.daily) {
      const now = new Date().toISOString();
      const sepId = newDailySeparatorId();
      const sep: DailySeparator = { id: sepId, at: now, note: null };
      await db().dailySeparators.add(sep);
      const newDaily: Daily = {
        id: newDailyId(),
        body: null,
        tagIds: [],
        startBoundary: { kind: "separator", refId: sepId },
        endBoundary: null,
        createdAt: now,
        updatedAt: now,
      };
      await db().dailies.add(newDaily);
    }
    setDailyDrawerOpen(true);
  }

  function handleCreate(): void {
    setCreateSheet(true);
  }

  async function handleWakeUp(): Promise<void> {
    if (!ongoingSleep) return;
    await completeActivity(ongoingSleep.id as ActivityId, new Date().toISOString());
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
              onOpenDailyDrawer={handleOpenDailyDrawer}
            />
          </div>
        )}
      </div>

      {/* タイムライン or エンプティステート */}
      <div className="px-1 mt-2">
        {ongoingSleep && (
          <div className="px-3 mb-3">
            <button
              type="button"
              onClick={handleWakeUp}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold border-none cursor-pointer"
              style={{
                background: "var(--kind-event-wake, #FFB300)",
                color: "white",
              }}
            >
              <KindIcon kindId="wake" size={16} />
              起床
            </button>
          </div>
        )}
        {data.allActivities.length > 0 || data.daily?.startKind === "wake" ? (
          <Timeline
            activities={data.allActivities}
            daily={data.daily}
            dateKey={focusedDate}
            activityTypesById={data.activityTypesById}
            projectsById={data.projectsById}
            paymentLabelsById={labelsById}
            onSelectActivity={setDrawer}
            onOpenDailyDrawer={handleOpenDailyDrawer}
          />
        ) : (
          <EmptyDay
            date={focusedDate}
            onCreate={handleCreate}
            onOpenDailyDrawer={handleOpenDailyDrawer}
          />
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

      <DailyDrawer
        daily={data.daily}
        sleepPrev={sleepPrev}
        sleepNext={sleepNext}
      />
    </div>
  );
}
