import { KIND_SLEEP } from './kinds';
import type { Activity, Daily } from './types';

export function isSleepActivity(a: Activity): boolean {
  return a.kindIds.includes(KIND_SLEEP);
}

/**
 * resolveDaily — 主観的1日の境界算出。
 * BR-09/BR-10: 永続化しない派生エンティティ。隣接する起床時刻（睡眠.endAt）で区間を決める。
 */
export function resolveDaily(at: Date, activities: Activity[]): Daily {
  const wakeUps = activities
    .filter(isSleepActivity)
    .filter((a) => !!a.endAt)
    .map((a) => ({ id: a.id, t: new Date(a.endAt!).getTime() }))
    .sort((a, b) => a.t - b.t);

  const tt = at.getTime();
  const start = [...wakeUps].reverse().find((w) => w.t <= tt);
  const end = wakeUps.find((w) => w.t > tt);

  return {
    start: start ? new Date(start.t).toISOString() : earliestPoint(activities).toISOString(),
    end: end ? new Date(end.t).toISOString() : undefined,
    startBoundary: start?.id,
    endBoundary: end?.id,
  };
}

function earliestPoint(activities: Activity[]): Date {
  if (activities.length === 0) return new Date(0);
  let min = Number.POSITIVE_INFINITY;
  for (const a of activities) {
    const t = new Date(a.startAt).getTime();
    if (t < min) min = t;
  }
  return new Date(min === Number.POSITIVE_INFINITY ? 0 : min);
}

/**
 * activitiesOfDaily — daily.start <= startAt < daily.end のアクティビティを返す。
 * end が未確定なら開区間扱い（無限大）。
 */
export function activitiesOfDaily(daily: Daily, activities: Activity[]): Activity[] {
  const s = new Date(daily.start).getTime();
  const e = daily.end ? new Date(daily.end).getTime() : Number.POSITIVE_INFINITY;
  return activities
    .filter((a) => {
      const t = new Date(a.startAt).getTime();
      return t >= s && t < e;
    })
    .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
}

/** 表示用：日付（YYYY-MM-DD, ローカル）に対応する正午を起点にデイリー算出 */
export function resolveDailyOfDate(dateStr: string, activities: Activity[]): Daily {
  const [y, m, d] = dateStr.split('-').map(Number);
  // ローカル正午を「その日らしい点」として使う（境界算出の起点）
  const noon = new Date(y, (m ?? 1) - 1, d ?? 1, 12, 0, 0, 0);
  return resolveDaily(noon, activities);
}
