'use client';

import { useEffect, useState } from 'react';
import type { Daily, Activity } from '@/lib/domain';

function fmt(d: Date) {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function durationStr(ms: number) {
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export function DailyBanner({
  daily,
  sleepBefore,
  isToday,
}: {
  daily: Daily;
  sleepBefore?: Activity;
  isToday: boolean;
}) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
  }, []);

  const wakeUpAt = new Date(daily.start);
  const wakeUpStr = fmt(wakeUpAt);
  const endStr = daily.end ? fmt(new Date(daily.end)) : '継続中';

  const sleepFrom = sleepBefore ? new Date(sleepBefore.startAt) : null;
  const sleepTo = sleepBefore?.endAt ? new Date(sleepBefore.endAt) : null;
  const sleepMs = sleepFrom && sleepTo ? sleepTo.getTime() - sleepFrom.getTime() : 0;

  return (
    <section className="px-5 mt-4 mb-2">
      <div className="relative overflow-hidden">
        {/* 印章のように右肩に押された hanko */}
        {isToday && (
          <div
            className="hanko absolute -right-1 top-2 z-10 animate-stamp"
            style={{ fontSize: '0.85rem' }}
          >
            本日
          </div>
        )}

        <div className="flex items-baseline gap-3 pr-16">
          <div className="text-[0.62rem] tracking-wider3 text-sumi-mute font-display">
            一日の境
          </div>
          <div className="flex-1 chapter-rule" />
        </div>

        {/* 起床 → 次の起床 */}
        <div className="mt-3 flex items-baseline gap-2 flex-wrap">
          <span className="text-[0.65rem] tracking-wider2 text-sumi-mute">起床</span>
          <span className="font-num text-2xl text-sumi tabular-nums leading-none ink-underline">
            {wakeUpStr}
          </span>
          <span className="text-sumi-faint font-display text-base px-1">→</span>
          <span className="text-[0.65rem] tracking-wider2 text-sumi-mute">次の起床</span>
          <span className="font-num text-lg text-sumi-soft tabular-nums leading-none">
            {endStr === '継続中' ? (
              <span className="text-sumi-mute italic font-display animate-breath">継続中</span>
            ) : (
              endStr
            )}
          </span>
        </div>

        {/* 睡眠帯：直前の睡眠の可視化 */}
        {sleepFrom && sleepTo && (
          <div className="mt-3 flex items-center gap-2">
            <span className="kind-chip" data-kind="sleep">
              <span className="font-display text-[0.7rem]">睡眠</span>
            </span>
            <div className="font-num text-[0.7rem] text-sumi-mute tabular-nums">
              {fmt(sleepFrom)} – {fmt(sleepTo)}
            </div>
            <div className="font-num text-[0.7rem] text-aizome tabular-nums">
              ({durationStr(sleepMs)})
            </div>
          </div>
        )}

        {/* 視覚的な睡眠ウォッシュ */}
        {sleepFrom && sleepTo && (
          <div className="mt-2 h-2 rounded-full overflow-hidden bg-washi-deep relative">
            <div
              className="absolute inset-y-0 bg-aizome/30 rounded-full"
              style={{
                left: `${Math.max(0, ((sleepFrom.getHours() * 60 + sleepFrom.getMinutes()) / 1440) * 100)}%`,
                width: `${Math.min(100, (sleepMs / 86_400_000) * 100)}%`,
              }}
            />
            <div
              className="absolute inset-y-0 bg-shu/40"
              style={{
                left: `${now ? ((now.getHours() * 60 + now.getMinutes()) / 1440) * 100 : 0}%`,
                width: '2px',
              }}
            />
          </div>
        )}
      </div>
    </section>
  );
}
