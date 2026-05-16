'use client';

import { useEffect, useState } from 'react';

function fmtTime(d: Date) {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function AppHeader() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="relative pt-5 pb-3 px-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[0.62rem] tracking-wider3 text-sumi-mute font-display">
            家 計 簿 日 記
          </div>
          <div className="mt-0.5 text-[1.55rem] font-display text-sumi leading-none">
            五帖目
            <span className="ml-1 text-[0.7rem] tracking-wider2 text-sumi-faint align-middle">
              v5
            </span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[0.6rem] text-sumi-faint tracking-wider2">ただ今</div>
          <div className="font-num text-base text-sumi mt-0.5 tabular-nums">
            {now ? fmtTime(now) : '--:--'}
          </div>
        </div>
      </div>
      <div className="chapter-rule mt-3" />
    </header>
  );
}
