import { db } from "./index";
import { newDailyId, newDailySeparatorId } from "@/lib/domain/ids";
import { resolveAllDailies } from "@/lib/domain/daily-boundaries";
import type {
  Activity,
  Daily,
  DailyId,
  DailySeparator,
  ResolvedDaily,
} from "@/lib/domain/types";

async function loadSleepActivities(): Promise<Activity[]> {
  const sleepTypes = await db().activityTypes.where("isSleep").equals(1 as never).toArray();
  if (sleepTypes.length === 0) {
    // fallback: filter from all (boolean indices vary by browser)
    const all = await db().activityTypes.toArray();
    const sleepIds = new Set(all.filter((t) => t.isSleep).map((t) => t.id));
    return db()
      .activities.filter((a) => a.typeId !== null && sleepIds.has(a.typeId))
      .toArray();
  }
  const ids = new Set(sleepTypes.map((t) => t.id));
  return db()
    .activities.filter((a) => a.typeId !== null && ids.has(a.typeId))
    .toArray();
}

export async function listResolvedDailies(): Promise<ResolvedDaily[]> {
  const [dailies, separators, sleepActs] = await Promise.all([
    db().dailies.toArray(),
    db().dailySeparators.toArray(),
    loadSleepActivities(),
  ]);

  return resolveAllDailies(dailies, {
    sleepActivitiesById: new Map(sleepActs.map((a) => [a.id, a])),
    separatorsById: new Map(separators.map((s) => [s.id, s])),
  });
}

/**
 * Ensure that a Sleep activity (with confirmed endedAt) yields a Daily.
 * Idempotent — if a Daily with the same wake-up Sleep already exists, do nothing.
 */
export async function ensureDailyForWake(sleepActivity: Activity): Promise<DailyId | null> {
  if (sleepActivity.endedAt === null) return null;
  const existing = await db()
    .dailies.filter((d) => d.startBoundary.kind === "wake" && d.startBoundary.refId === sleepActivity.id)
    .first();
  if (existing) return existing.id;

  const now = new Date().toISOString();
  const daily: Daily = {
    id: newDailyId(),
    body: null,
    tagIds: [],
    startBoundary: { kind: "wake", refId: sleepActivity.id },
    endBoundary: null,
    createdAt: now,
    updatedAt: now,
  };

  await db().dailies.add(daily);

  // Link previous Daily's endBoundary to this Sleep
  const prev = await db()
    .dailies.filter((d) => d.endBoundary === null && d.id !== daily.id)
    .first();
  if (prev) {
    await db().dailies.update(prev.id, {
      endBoundary: { kind: "wake", refId: sleepActivity.id },
      updatedAt: now,
    });
  }

  return daily.id;
}

export async function addSeparator(atIso: string, note: string | null): Promise<DailySeparator> {
  const sep: DailySeparator = {
    id: newDailySeparatorId(),
    at: atIso,
    note,
  };
  await db().dailySeparators.add(sep);

  // Find the active Daily that contains this instant; split into two Dailies.
  const dailies = await listResolvedDailies();
  const target = dailies.find(
    (d) => d.startedAt <= atIso && (d.endedAt === null || atIso < d.endedAt),
  );
  const now = new Date().toISOString();
  if (target) {
    // Close target with this separator
    await db().dailies.update(target.id, {
      endBoundary: { kind: "separator", refId: sep.id },
      updatedAt: now,
    });
    // Create new Daily starting at the separator
    const next: Daily = {
      id: newDailyId(),
      body: null,
      tagIds: [],
      startBoundary: { kind: "separator", refId: sep.id },
      endBoundary: target.endBoundary,
      createdAt: now,
      updatedAt: now,
    };
    await db().dailies.add(next);
  }
  return sep;
}

export async function updateDailyBody(id: DailyId, body: string): Promise<void> {
  await db().dailies.update(id, { body, updatedAt: new Date().toISOString() });
}
