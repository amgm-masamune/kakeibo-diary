import type { Activity } from "./types";

/**
 * sleepActivities のうち endedAt === null のものを返す（最新順 → 先頭）。
 */
export function findOngoingSleep(sleepActivities: Activity[]): Activity | null {
  const ongoing = sleepActivities.filter((a) => a.endedAt === null);
  if (ongoing.length === 0) return null;
  ongoing.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  return ongoing[0];
}

/**
 * 最後の就寝から24時間以内かどうかを判定する。
 */
export function isWithin24h(sleepStartedAt: string, now: string): boolean {
  return Date.parse(now) - Date.parse(sleepStartedAt) < 24 * 3600 * 1000;
}
