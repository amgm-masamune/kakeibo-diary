"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { ANCHOR } from "@/lib/seed";
import { DailyScreen } from "@/components/daily/DailyScreen";

function todayYmd(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${da}`;
}

export default function Home() {
  const hydrated = useAppStore((s) => s.hydrated);
  const [today, setToday] = useState<string>(ANCHOR);

  useEffect(() => {
    setToday(todayYmd());
  }, []);

  if (!hydrated) return <PageSkeleton />;

  // Default landing = today, but if today has no data we still show today (empty state)
  return <DailyScreen ymd={today} todayYmd={today} basePath="/daily" />;
}

function PageSkeleton() {
  return (
    <div className="mx-auto max-w-[680px] space-y-3 px-3 py-4">
      <div className="h-12 animate-pulse rounded-md bg-border/40" />
      <div className="h-40 animate-pulse rounded-md bg-border/40" />
      <div className="h-64 animate-pulse rounded-md bg-border/40" />
    </div>
  );
}
