import type { Activity, ActivityType, Daily } from "./types";
import { ymdString, startOfDayJST } from "./formatters";

export interface DailyRange {
  id: string;            // YYYY-MM-DD
  startIso: string;
  endIso: string;
  wakeAt: string;
  bedAt?: string | null;
  nextWakeAt?: string | null;
}

/**
 * From the list of sleep activities, derive the daily ranges.
 * Daily N range = [SleepN.endedAt, SleepN+1.endedAt)
 */
export function deriveDailyRanges(
  activities: Activity[],
  types: ActivityType[]
): DailyRange[] {
  const sleepTypeIds = new Set(types.filter((t) => t.isSleep).map((t) => t.id));
  const sleeps = activities
    .filter((a) => a.typeId && sleepTypeIds.has(a.typeId))
    .filter((a) => a.endedAt)
    .sort((a, b) => new Date(a.endedAt!).getTime() - new Date(b.endedAt!).getTime());

  const out: DailyRange[] = [];
  for (let i = 0; i < sleeps.length; i++) {
    const cur = sleeps[i];
    const next = sleeps[i + 1];
    const wakeAt = cur.endedAt!;
    const bedAt = next ? next.startedAt : null;
    const nextWakeAt = next ? next.endedAt ?? null : null;
    const endIso = nextWakeAt ?? new Date().toISOString();
    out.push({
      id: ymdString(wakeAt),
      startIso: wakeAt,
      endIso,
      wakeAt,
      bedAt,
      nextWakeAt,
    });
  }
  return out;
}

export function findDailyById(
  ranges: DailyRange[],
  id: string
): DailyRange | undefined {
  return ranges.find((r) => r.id === id);
}

export function findCurrentDaily(ranges: DailyRange[]): DailyRange | undefined {
  const now = Date.now();
  return ranges.find((r) => {
    const s = new Date(r.startIso).getTime();
    const e = new Date(r.endIso).getTime();
    return s <= now && now < e;
  });
}

/**
 * Activities whose startedAt falls in the daily range.
 * Also includes the bookend sleep activities visually.
 */
export function activitiesInDaily(
  activities: Activity[],
  range: DailyRange
): Activity[] {
  const s = new Date(range.startIso).getTime();
  const e = new Date(range.endIso).getTime();
  return activities.filter((a) => {
    const t = new Date(a.startedAt).getTime();
    return t >= s && t < e;
  });
}

export function dailyForYmd(
  ranges: DailyRange[],
  ymd: string
): DailyRange | undefined {
  // exact match
  const exact = ranges.find((r) => r.id === ymd);
  if (exact) return exact;
  // closest: a daily whose civil day equals ymd
  return ranges.find((r) => {
    const day = startOfDayJST(ymd).getTime();
    const s = new Date(r.startIso).getTime();
    return s <= day && day < new Date(r.endIso).getTime();
  });
}
