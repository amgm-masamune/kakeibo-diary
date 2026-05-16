"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppStore, newId } from "@/lib/store";
import {
  activitiesInDaily,
  dailyForYmd,
  deriveDailyRanges,
} from "@/lib/daily";
import { addDaysYmd } from "@/lib/formatters";
import { WeekCalendar } from "@/components/calendar/WeekCalendar";
import { MonthCalendar } from "@/components/calendar/MonthCalendar";
import { DailySummaryCard } from "@/components/daily/DailySummaryCard";
import { TimelineView } from "@/components/timeline/TimelineView";
import { ActivityDrawer } from "@/components/drawer/ActivityDrawer";
import { Header } from "@/components/common/Header";
import { Button } from "@/components/common/Button";

interface Props {
  ymd: string;          // YYYY-MM-DD
  todayYmd: string;     // YYYY-MM-DD for "today" highlight
  basePath?: string;    // base href; e.g. "/" or "/daily"
}

export function DailyScreen({ ymd, todayYmd, basePath = "/daily" }: Props) {
  const router = useRouter();
  const activities = useAppStore((s) => s.activities);
  const types = useAppStore((s) => s.activityTypes);
  const projects = useAppStore((s) => s.projects);
  const tags = useAppStore((s) => s.tags);
  const dailies = useAppStore((s) => s.dailies);
  const upsertDaily = useAppStore((s) => s.upsertDaily);
  const completeActivity = useAppStore((s) => s.completeActivity);
  const moveActivityIndent = useAppStore((s) => s.moveActivityIndent);

  const [drawerId, setDrawerId] = useState<string | null>(null);
  const [calendarExpanded, setCalendarExpanded] = useState(false);

  const ranges = useMemo(() => deriveDailyRanges(activities, types), [activities, types]);
  const range = useMemo(() => dailyForYmd(ranges, ymd), [ranges, ymd]);
  const daily = useMemo(
    () => dailies.find((d) => d.id === ymd) ?? dailies.find((d) => d.id === range?.id),
    [dailies, ymd, range]
  );
  const acts = useMemo(
    () => (range ? activitiesInDaily(activities, range) : []),
    [range, activities]
  );

  const totalPay = useMemo(
    () => acts.reduce((s, a) => s + a.payments.reduce((x, p) => x + p.amount, 0), 0),
    [acts]
  );

  const datesWithData = useMemo(() => {
    const set = new Set<string>();
    for (const r of ranges) set.add(r.id);
    return set;
  }, [ranges]);

  const open = activities.find((a) => a.id === drawerId) ?? null;

  return (
    <>
      <Header title="デイリー" />
      <div className="mx-auto max-w-[680px] space-y-4 px-3 py-3">
        {/* Day nav */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => router.push(`${basePath}/${addDaysYmd(ymd, -1)}`)}
            className="rounded-md px-3 py-1.5 text-[13px] font-medium text-text-secondary hover:bg-accent-50 hover:text-accent-600"
            aria-label="前日"
          >
            ‹ 前日
          </button>
          <button
            onClick={() => router.push(`${basePath}/${todayYmd}`)}
            className="rounded-md px-3 py-1.5 text-[12px] font-medium text-accent-600 hover:bg-accent-50"
          >
            今日へ
          </button>
          <button
            onClick={() => router.push(`${basePath}/${addDaysYmd(ymd, 1)}`)}
            className="rounded-md px-3 py-1.5 text-[13px] font-medium text-text-secondary hover:bg-accent-50 hover:text-accent-600"
            aria-label="翌日"
          >
            翌日 ›
          </button>
        </div>

        {/* Calendar */}
        {calendarExpanded ? (
          <MonthCalendar
            selected={ymd}
            today={todayYmd}
            hrefFor={(d) => `${basePath}/${d}`}
            hasDataFor={(d) => datesWithData.has(d)}
            onCollapse={() => setCalendarExpanded(false)}
          />
        ) : (
          <WeekCalendar
            selected={ymd}
            today={todayYmd}
            hrefFor={(d) => `${basePath}/${d}`}
            hasDataFor={(d) => datesWithData.has(d)}
            onToggleExpanded={() => setCalendarExpanded(true)}
          />
        )}

        {/* Daily summary card */}
        <DailySummaryCard
          daily={daily}
          range={range}
          totalPay={totalPay}
          tags={tags}
          onSave={(body, tagIds) =>
            upsertDaily({
              id: range?.id ?? ymd,
              body,
              tagIds,
            })
          }
        />

        {/* Quick add */}
        <div className="flex justify-end">
          <Button
            variant="primary"
            size="sm"
            onClick={() => router.push(`/activities/new?date=${range?.id ?? ymd}`)}
          >
            ＋ 新しいアクティビティ
          </Button>
        </div>

        {/* Timeline */}
        <TimelineView
          activities={acts}
          activityTypes={types}
          projects={projects}
          tags={tags}
          onOpenDrawer={(id) => setDrawerId(id)}
          onAddNext={(id) => {
            const a = activities.find((x) => x.id === id);
            if (!a) return;
            const startedAt = a.endedAt ?? new Date().toISOString();
            router.push(
              `/activities/new?prev=${encodeURIComponent(id)}&start=${encodeURIComponent(startedAt)}`
            );
          }}
          onAddChild={(id) => {
            router.push(`/activities/new?parent=${encodeURIComponent(id)}`);
          }}
          onIndentIn={(id) => moveActivityIndent(id, "in")}
          onIndentOut={(id) => moveActivityIndent(id, "out")}
          onComplete={(id) =>
            completeActivity(id, new Date().toISOString())
          }
          onProjectAddChild={(projectId) =>
            router.push(`/activities/new?project=${encodeURIComponent(projectId)}`)
          }
        />
      </div>

      <ActivityDrawer
        open={drawerId !== null}
        activity={open}
        activityTypes={types}
        projects={projects}
        tags={tags}
        onClose={() => setDrawerId(null)}
        onComplete={(id, end) => {
          completeActivity(id, end);
          setDrawerId(null);
        }}
      />
    </>
  );
}
