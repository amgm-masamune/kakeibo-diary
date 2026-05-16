'use client';

import Link from 'next/link';
import clsx from 'clsx';

const WEEK_KANJI = ['日', '月', '火', '水', '木', '金', '土'];

function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function fmt(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(d: Date, n: number): Date {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
}

function toJpMonth(d: Date): string {
  return `${d.getFullYear()}年 ${d.getMonth() + 1}月`;
}

export function DateNav({ dateStr }: { dateStr: string }) {
  const current = parseDate(dateStr);
  // 7日分（中央が currentの曜日=current固定）。今日を中央近くに寄せる。
  const days = Array.from({ length: 7 }, (_, i) => addDays(current, i - 3));

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = fmt(today);

  return (
    <section className="px-5 pt-3">
      <div className="flex items-baseline justify-between">
        <div className="font-display text-sumi-soft text-sm tracking-wider2">
          {toJpMonth(current)}
        </div>
        <div className="flex items-center gap-1">
          <Link
            href={`/daily/${fmt(addDays(current, -1))}`}
            className="btn-ghost h-7 w-7 rounded font-display text-sm"
            aria-label="前日"
          >
            ←
          </Link>
          <Link
            href={`/daily/${todayStr}`}
            className="btn-ghost h-7 px-2 rounded text-[0.65rem] tracking-wider2 font-display border border-sumi/15"
          >
            本日
          </Link>
          <Link
            href={`/daily/${fmt(addDays(current, 1))}`}
            className="btn-ghost h-7 w-7 rounded font-display text-sm"
            aria-label="翌日"
          >
            →
          </Link>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1">
        {days.map((d) => {
          const dStr = fmt(d);
          const isCurrent = dStr === dateStr;
          const isToday = dStr === todayStr;
          const dow = d.getDay();
          return (
            <Link
              key={dStr}
              href={`/daily/${dStr}`}
              className={clsx(
                'group flex flex-col items-center pt-1.5 pb-2 rounded-sm relative',
                'transition-all duration-300',
                isCurrent && 'bg-washi-deep',
              )}
            >
              <span
                className={clsx(
                  'text-[0.55rem] tracking-wider2',
                  dow === 0 && 'text-shu-deep',
                  dow === 6 && 'text-aizome',
                  dow !== 0 && dow !== 6 && 'text-sumi-mute',
                )}
              >
                {WEEK_KANJI[dow]}
              </span>
              <span
                className={clsx(
                  'mt-0.5 font-display text-lg tabular-nums leading-none',
                  isCurrent ? 'text-sumi' : 'text-sumi-soft',
                )}
              >
                {d.getDate()}
              </span>
              {isToday && (
                <span className="mt-1 h-[3px] w-[3px] rounded-full bg-shu" />
              )}
              {isCurrent && !isToday && (
                <span className="absolute -top-0.5 right-1 text-[0.5rem] text-shu font-display">
                  ・
                </span>
              )}
              {isCurrent && (
                <span className="absolute inset-x-1 -bottom-px h-[2px] bg-sumi/70" />
              )}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
