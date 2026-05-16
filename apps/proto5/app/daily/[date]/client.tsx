'use client';

import { useMemo } from 'react';
import { useApp } from '@/lib/store/store';
import { Hydrated } from '@/components/Hydrated';
import { AppHeader } from '@/components/AppHeader';
import { DateNav } from '@/components/DateNav';
import { DailyBanner } from '@/components/DailyBanner';
import { Timeline } from '@/components/Timeline';
import { FAB } from '@/components/FAB';
import { BottomNav } from '@/components/BottomNav';
import { RecordDrawer } from '@/components/RecordDrawer';
import { KIND_SLEEP } from '@/lib/domain';

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function DailyPageClient({ dateStr }: { dateStr: string }) {
  return (
    <>
      <AppHeader />
      <Hydrated fallback={<InitialShell dateStr={dateStr} />}>
        <Body dateStr={dateStr} />
      </Hydrated>
      <BottomNav />
      <Hydrated>
        <RecordDrawer />
      </Hydrated>
    </>
  );
}

function Body({ dateStr }: { dateStr: string }) {
  const activities = useApp((s) => s.activities);
  const daily = useMemo(() => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const noon = new Date(y, (m ?? 1) - 1, d ?? 1, 12, 0, 0, 0).getTime();
    const wakes = activities
      .filter((a) => a.kindIds.includes(KIND_SLEEP) && !!a.endAt)
      .map((a) => ({ id: a.id, t: new Date(a.endAt!).getTime() }))
      .sort((x, y) => x.t - y.t);
    const startW = [...wakes].reverse().find((w) => w.t <= noon);
    const endW = wakes.find((w) => w.t > noon);
    return {
      start: startW ? new Date(startW.t).toISOString() : new Date(noon - 12 * 3600_000).toISOString(),
      end: endW ? new Date(endW.t).toISOString() : undefined,
      startBoundary: startW?.id,
    };
  }, [activities, dateStr]);

  const sleepBefore = daily.startBoundary
    ? activities.find((a) => a.id === daily.startBoundary)
    : undefined;

  return (
    <>
      <DateNav dateStr={dateStr} />
      <DailyBanner daily={daily} sleepBefore={sleepBefore} isToday={dateStr === todayStr()} />
      <Timeline dateStr={dateStr} />
      <FAB />
    </>
  );
}

function InitialShell({ dateStr }: { dateStr: string }) {
  return (
    <>
      <DateNav dateStr={dateStr} />
      <section className="px-5 mt-4 mb-2">
        <div className="text-[0.62rem] tracking-wider3 text-sumi-mute font-display">
          一日の境
        </div>
        <div className="mt-3 h-8 w-44 bg-washi-deep/40 rounded animate-pulse" />
      </section>
      <section className="px-5 mt-5 space-y-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-14 bg-washi-deep/30 rounded animate-pulse" />
        ))}
      </section>
    </>
  );
}
