import { db } from "./index";
import { newActivityId, newDailyId, newDailySeparatorId } from "@/lib/domain/ids";
import { resolveAllDailies } from "@/lib/domain/daily-boundaries";
import { initialDisplayDate } from "@/lib/domain/daily-date";
import type {
  Activity,
  ActivityId,
  ActivityTypeId,
  Daily,
  DailyId,
  DailySeparator,
  ResolvedDaily,
} from "@/lib/domain/types";

async function loadSleepActivities(): Promise<Activity[]> {
  const sleepTypes = await db().activityTypes.where("isSleep").equals(1 as never).toArray();
  if (sleepTypes.length === 0) {
    // フォールバック: 全件からフィルタリング（ブール型インデックスはブラウザによって異なる）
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
 * 確定済み endedAt を持つ睡眠アクティビティに対応するデイリーを作成する。
 * 冪等 — 同一の起床睡眠に対するデイリーが既に存在する場合は何もしない。
 */
export async function ensureDailyForWake(sleepActivity: Activity): Promise<DailyId | null> {
  if (sleepActivity.endedAt === null) return null;
  const existing = await db()
    .dailies.filter((d) => d.startBoundary.kind === "wake" && d.startBoundary.refId === sleepActivity.id)
    .first();
  if (existing) return existing.id;

  const now = new Date().toISOString();
  const displayDate = initialDisplayDate(now);
  const daily: Daily = {
    id: newDailyId(),
    body: null,
    tagIds: [],
    startBoundary: { kind: "wake", refId: sleepActivity.id },
    endBoundary: null,
    displayStartDate: displayDate,
    displayEndDate: displayDate,
    createdAt: now,
    updatedAt: now,
  };

  await db().dailies.add(daily);

  // 前のデイリーの endBoundary をこの睡眠に紐付ける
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

/**
 * 起床フロー専用のデイリー作成。
 * displayStartDate/displayEndDate を 21時ルールで初期化する。
 * 前のデイリーの endBoundary も更新する。
 */
export async function createDailyForWakeUp(
  sleepActivityId: string,
  now: string,
): Promise<DailyId> {
  const displayDate = initialDisplayDate(now);
  const daily: Daily = {
    id: newDailyId(),
    body: null,
    tagIds: [],
    startBoundary: { kind: "wake", refId: sleepActivityId as Daily["startBoundary"]["refId"] },
    endBoundary: null,
    displayStartDate: displayDate,
    displayEndDate: displayDate,
    createdAt: now,
    updatedAt: now,
  };

  await db().dailies.add(daily);

  // 前のデイリーの endBoundary をこの睡眠に紐付ける
  const prev = await db()
    .dailies.filter((d) => d.endBoundary === null && d.id !== daily.id)
    .first();
  if (prev) {
    await db().dailies.update(prev.id, {
      endBoundary: { kind: "wake", refId: sleepActivityId as Daily["startBoundary"]["refId"] },
      updatedAt: now,
    });
  }

  return daily.id;
}

/**
 * 起床フロー: 前回の就寝（endedAt===null）を完了させてデイリーを作成する。
 */
export async function startDayByWakeUpExistingSleep(
  sleepId: ActivityId,
  now: string,
): Promise<DailyId> {
  await db().activities.update(sleepId, { endedAt: now, updatedAt: now });
  return createDailyForWakeUp(sleepId, now);
}

/**
 * 起床フロー: 新規睡眠を作成してデイリーを作成する（推定就寝: startedAtEstimated=true）。
 * 睡眠の startedAt は起床から 6 時間前で設定する。
 */
export async function startDayByWakeUpNewSleep(
  sleepTypeId: ActivityTypeId,
  now: string,
): Promise<{ dailyId: DailyId; sleepId: ActivityId }> {
  const sleepStartedAt = new Date(Date.parse(now) - 6 * 3600 * 1000).toISOString();
  const sleepId = newActivityId();
  const sleep: Activity = {
    id: sleepId,
    title: "就寝",
    body: null,
    startedAt: sleepStartedAt,
    endedAt: now,
    typeId: sleepTypeId,
    importance: "medium",
    parentId: null,
    projectIds: [],
    tagIds: [],
    payments: [],
    orderIndex: 0,
    startedAtEstimated: true,
    createdAt: now,
    updatedAt: now,
  };
  await db().activities.add(sleep);
  const dailyId = await createDailyForWakeUp(sleepId, now);
  return { dailyId, sleepId };
}

/**
 * 起床フロー「別の睡眠を作成する」: 前回デイリーのendBoundaryを変更せずに新規睡眠を作成してデイリーを開始する。
 * startDayByWakeUpNewSleep との違い: 前回デイリーのendBoundaryを更新しない。
 */
export async function startDayByWakeUpStandaloneSleep(
  sleepTypeId: ActivityTypeId,
  now: string,
): Promise<{ dailyId: DailyId; sleepId: ActivityId }> {
  const sleepStartedAt = new Date(Date.parse(now) - 6 * 3600 * 1000).toISOString();
  const sleepId = newActivityId();
  const sleep: Activity = {
    id: sleepId,
    title: "就寝",
    body: null,
    startedAt: sleepStartedAt,
    endedAt: now,
    typeId: sleepTypeId,
    importance: "medium",
    parentId: null,
    projectIds: [],
    tagIds: [],
    payments: [],
    orderIndex: 0,
    startedAtEstimated: true,
    createdAt: now,
    updatedAt: now,
  };
  await db().activities.add(sleep);

  const displayDate = initialDisplayDate(now);
  const daily: Daily = {
    id: newDailyId(),
    body: null,
    tagIds: [],
    startBoundary: { kind: "wake", refId: sleepId as Daily["startBoundary"]["refId"] },
    endBoundary: null,
    displayStartDate: displayDate,
    displayEndDate: displayDate,
    createdAt: now,
    updatedAt: now,
  };
  await db().dailies.add(daily);

  return { dailyId: daily.id, sleepId };
}

export async function addSeparator(atIso: string, note: string | null): Promise<DailySeparator> {
  const sep: DailySeparator = {
    id: newDailySeparatorId(),
    at: atIso,
    note,
  };
  await db().dailySeparators.add(sep);

  // この時刻を含むアクティブなデイリーを見つけ、2つに分割する。
  const dailies = await listResolvedDailies();
  const target = dailies.find(
    (d) => d.startedAt <= atIso && (d.endedAt === null || atIso < d.endedAt),
  );
  const now = new Date().toISOString();
  if (target) {
    // セパレーターでターゲットを閉じる
    await db().dailies.update(target.id, {
      endBoundary: { kind: "separator", refId: sep.id },
      updatedAt: now,
    });
    // セパレーター起点の新しいデイリーを作成する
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
