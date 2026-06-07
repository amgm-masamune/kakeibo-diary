import { db } from "./index";
import { createSeparator } from "./separators";
import { newActivityId, newDailyId, newSeparatorId } from "@/lib/domain/ids";
import { resolveAllDailies } from "@/lib/domain/daily-boundaries";
import { initialDisplayDate } from "@/lib/domain/daily-date";
import type { DrawerSession } from "@/lib/db/activities";
import type {
  Activity,
  ActivityId,
  ActivityTypeId,
  Daily,
  DailyId,
  Separator,
  SeparatorId,
  ResolvedDaily,
} from "@/lib/domain/types";

/** 起床フローの「カレンダー分岐」を表す。 */
export type WakeUpBranch = "sameDay" | "nextDay";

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
    db().separators.toArray(),
    loadSleepActivities(),
  ]);

  return resolveAllDailies(dailies, {
    separatorsById: new Map(separators.map((s) => [s.id, s])),
    sleepActivitiesById: new Map(sleepActs.map((a) => [a.id, a])),
  });
}

/**
 * 新規デイリーを作成する。
 * 新規 Separator を作成して startSeparatorId に設定し、endSeparatorId=null で開始する。
 * @param at 開始境界時刻（ISO 日時文字列）
 * @param now 現在時刻（ISO 日時文字列、displayDate 計算・createdAt に使用）
 * @param source 境界の由来
 */
export async function createDaily(
  at: string,
  now: string,
  source?: "fixedTime" | "wake",
): Promise<{ dailyId: DailyId; separatorId: string }> {
  const sep = await createSeparator(at, source);
  const displayDate = initialDisplayDate(now);
  const daily: Daily = {
    id: newDailyId(),
    body: null,
    tagIds: [],
    startSeparatorId: sep.id,
    endSeparatorId: null,
    displayStartDate: displayDate,
    displayEndDate: displayDate,
    createdAt: now,
    updatedAt: now,
  };
  await db().dailies.add(daily);
  return { dailyId: daily.id, separatorId: sep.id };
}

/**
 * 起床フロー: 前回の就寝（endedAt===null）を完了させてデイリーを作成する。
 * 起床時刻を境界（Separator）として新規作成し、startSeparatorId に設定する。
 * 前のデイリー（進行中）の endSeparatorId も同じ Separator で更新する（連続）。
 *
 * @deprecated R4 以降は `startDayByWakeUp` を使用すること。
 */
export async function startDayByWakeUpExistingSleep(
  sleepId: ActivityId,
  now: string,
): Promise<DailyId> {
  await db().activities.update(sleepId, { endedAt: now, updatedAt: now });
  return createDailyWithSharedOrNewSeparator(now, "wake");
}

/**
 * 起床フロー: 新規睡眠を作成してデイリーを作成する（推定就寝: startedAtEstimated=true）。
 * 睡眠の startedAt は起床から 6 時間前で設定する。
 *
 * @deprecated R4 以降は `startDayByWakeUp` を使用すること。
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
  const dailyId = await createDailyWithSharedOrNewSeparator(now, "wake");
  return { dailyId, sleepId };
}

/**
 * 起床時刻を開始境界として新しいデイリーを作成する。
 * 進行中の前デイリーがあれば、同じ Separator で終了境界を設定（連続）。
 */
async function createDailyWithSharedOrNewSeparator(
  now: string,
  source: "wake" | "fixedTime",
): Promise<DailyId> {
  const sep = await createSeparator(now, source);
  const displayDate = initialDisplayDate(now);
  const daily: Daily = {
    id: newDailyId(),
    body: null,
    tagIds: [],
    startSeparatorId: sep.id,
    endSeparatorId: null,
    displayStartDate: displayDate,
    displayEndDate: displayDate,
    createdAt: now,
    updatedAt: now,
  };
  await db().dailies.add(daily);

  // 前のデイリー（進行中）の endSeparatorId を同じ Separator に設定（連続）
  const prev = await db()
    .dailies.filter((d) => d.endSeparatorId === null && d.id !== daily.id)
    .first();
  if (prev) {
    await db().dailies.update(prev.id, {
      endSeparatorId: sep.id,
      updatedAt: now,
    });
  }

  return daily.id;
}

export async function updateDailyBody(id: DailyId, body: string): Promise<void> {
  await db().dailies.update(id, { body, updatedAt: new Date().toISOString() });
}

/**
 * デイリーのフィールドを追跡保存する（pre-image を session.originalDailies に退避）。
 * 開始/終了境界の時刻は Separator 経由で更新するため、startAt/endAt は Separator を更新する。
 */
export async function updateDailyTracked(
  dailyId: DailyId,
  patch: {
    body?: string;
    displayStartDate?: string;
    displayEndDate?: string;
  },
  session: DrawerSession,
): Promise<void> {
  await db().transaction("rw", db().dailies, async () => {
    if (!session.originalDailies.has(dailyId)) {
      const existing = await db().dailies.get(dailyId);
      session.originalDailies.set(dailyId, existing ?? null);
    }
    await db().dailies.update(dailyId, { ...patch, updatedAt: new Date().toISOString() });
  });
}

/**
 * デイリーの開始/終了境界の参照（startSeparatorId / endSeparatorId）を追跡更新する。
 * デイリードロワーの境界セレクタで「共有（連動）」「＋新規追加（detach・gap）」を切り替える際に使う。
 * pre-image は session.originalDailies に退避する。
 */
export async function updateDailySeparatorRefTracked(
  dailyId: DailyId,
  patch: { startSeparatorId?: SeparatorId; endSeparatorId?: SeparatorId | null },
  session: DrawerSession,
): Promise<void> {
  await db().transaction("rw", db().dailies, async () => {
    if (!session.originalDailies.has(dailyId)) {
      const existing = await db().dailies.get(dailyId);
      session.originalDailies.set(dailyId, existing ?? null);
    }
    await db().dailies.update(dailyId, { ...patch, updatedAt: new Date().toISOString() });
  });
}

/**
 * Separator の時刻を追跡更新する（pre-image を session.originalSeparators に退避）。
 * 共有境界を更新すると隣接デイリーにも自動反映される。
 */
export async function updateSeparatorTracked(
  separatorId: SeparatorId,
  at: string,
  session: DrawerSession,
): Promise<void> {
  await db().transaction("rw", db().separators, async () => {
    if (!session.originalSeparators.has(separatorId)) {
      const existing = await db().separators.get(separatorId);
      session.originalSeparators.set(separatorId, existing ?? null);
    }
    await db().separators.update(separatorId, { at });
  });
}

/**
 * 新規 Separator を作成して追跡する（pre-image として null を登録）。
 */
export async function createSeparatorTracked(
  at: string,
  session: DrawerSession,
  source?: "fixedTime" | "wake",
): Promise<SeparatorId> {
  const sep: Separator = {
    id: newSeparatorId(),
    at,
    source,
  };
  session.originalSeparators.set(sep.id, null);
  await db().separators.add(sep);
  return sep.id;
}

// ====== R4: startDayByWakeUp / completeDaily ======

/** 前デイリーを取得する（endSeparatorId === null の最新のもの）。 */
async function findPrevOngoingDaily(excludeId?: DailyId): Promise<Daily | null> {
  const all = await db().dailies.filter((d) => d.endSeparatorId === null).toArray();
  const candidates = excludeId ? all.filter((d) => d.id !== excludeId) : all;
  if (candidates.length === 0) return null;
  // createdAt が最も古い（= 前日の）デイリー
  candidates.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return candidates[0];
}

/** 全アクティビティの最後（最新）の時刻を返す。アクティビティが無い場合は null。 */
async function findLastActivityTime(): Promise<string | null> {
  const all = await db().activities.orderBy("startedAt").reverse().first();
  return all?.startedAt ?? null;
}

/** 最後の睡眠アクティビティ（未完了/完了問わず）を返す。 */
async function findLatestSleep(): Promise<Activity | null> {
  const sleepTypes = await db().activityTypes.where("isSleep").equals(1 as never).toArray();
  const allTypes = sleepTypes.length > 0
    ? sleepTypes
    : (await db().activityTypes.toArray()).filter((t) => t.isSleep);
  const ids = new Set(allTypes.map((t) => t.id));
  const sleeps = await db().activities
    .filter((a) => a.typeId !== null && ids.has(a.typeId))
    .toArray();
  if (sleeps.length === 0) return null;
  sleeps.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  return sleeps[0];
}

/** 睡眠種類のうち代表的な1つのIDを返す。 */
async function findSleepTypeId(): Promise<ActivityTypeId | null> {
  const sleepTypes = await db().activityTypes.where("isSleep").equals(1 as never).toArray();
  const types = sleepTypes.length > 0
    ? sleepTypes
    : (await db().activityTypes.toArray()).filter((t) => t.isSleep);
  return types[0]?.id ?? null;
}

/**
 * 前デイリー（未完了）を完了させ、新デイリーに開始境界を設定する。
 * @param displayDate 新デイリーの表示日付（YYYY-MM-DD）。省略時は initialDisplayDate(at)（21時ルール）。
 *   「1日を始める」の明示操作では、見ているカレンダー日付を渡して 21時ルールを適用しない（バグ①）。
 */
async function completePrevAndCreateNew(
  at: string,
  session: DrawerSession,
  prevDaily: Daily | null,
  shareWithPrev: boolean,
  displayDate?: string,
): Promise<DailyId> {
  let startSeparatorId: SeparatorId;

  if (prevDaily && shareWithPrev && prevDaily.endSeparatorId) {
    // 前デイリーがすでに完了済みで endSeparatorId を持つ場合: その Separator を共有
    startSeparatorId = prevDaily.endSeparatorId;
  } else {
    // 新規 Separator を作成
    startSeparatorId = await createSeparatorTracked(at, session, "wake");
  }

  // 前デイリーが未完了なら endSeparatorId を設定（完了）
  if (prevDaily && prevDaily.endSeparatorId === null) {
    if (!session.originalDailies.has(prevDaily.id)) {
      session.originalDailies.set(prevDaily.id, prevDaily);
    }
    await db().dailies.update(prevDaily.id, {
      endSeparatorId: startSeparatorId,
      updatedAt: at,
    });
  }

  // 新デイリーを作成
  const resolvedDisplayDate = displayDate ?? initialDisplayDate(at);
  const daily: Daily = {
    id: newDailyId(),
    body: null,
    tagIds: [],
    startSeparatorId,
    endSeparatorId: null,
    displayStartDate: resolvedDisplayDate,
    displayEndDate: resolvedDisplayDate,
    createdAt: at,
    updatedAt: at,
  };
  session.originalDailies.set(daily.id, null);
  await db().dailies.add(daily);
  return daily.id;
}

/**
 * カレンダー起床フロー（R4 対応版）。
 * `branch` によって挙動が変わる:
 * - `sameDay`: 未完了の睡眠を完了するだけ（デイリーは作成しない）
 * - `nextDay`: 前デイリー完了 + 新デイリー作成（睡眠状況に応じて自動処理）
 *
 * ダイアログは出さず、意図は `branch` パラメータで表現する。
 */
export async function startDayByWakeUp(
  params: { branch: WakeUpBranch; sleepId?: ActivityId; at: string; displayDate?: string },
  session: DrawerSession,
): Promise<DailyId | null> {
  const { branch, sleepId, at, displayDate } = params;

  if (branch === "sameDay") {
    // 同日起床: 睡眠を完了するだけ（デイリーは作成しない）
    if (sleepId) {
      if (!session.originals.has(sleepId)) {
        const existing = await db().activities.get(sleepId);
        session.originals.set(sleepId, existing ?? null);
      }
      await db().activities.update(sleepId, { endedAt: at, updatedAt: at });
    }
    return null;
  }

  // branch === "nextDay": 前デイリー完了 + 今日のデイリーを作成
  const prevDaily = await findPrevOngoingDaily();

  if (prevDaily) {
    // 24時間超チェック: 最後のアクティビティ時刻 vs. at
    const lastActivityAt = await findLastActivityTime();
    const elapsed = lastActivityAt
      ? Date.parse(at) - Date.parse(lastActivityAt)
      : Infinity;
    const over24h = elapsed > 24 * 3600 * 1000;

    if (over24h) {
      // 24時間超: 前デイリーは未完了のまま、新デイリーを gap で作成
      return completePrevAndCreateNew(at, session, null, false, displayDate);
    }

    // 24時間以内: 睡眠状況に応じて処理
    if (sleepId) {
      // 未完了の睡眠を起床完了
      if (!session.originals.has(sleepId)) {
        const existing = await db().activities.get(sleepId);
        session.originals.set(sleepId, existing ?? null);
      }
      await db().activities.update(sleepId, { endedAt: at, updatedAt: at });
    } else {
      // 完了済み/睡眠なし: 暫定睡眠（就寝=起床6h前）を作成して完了
      const sleepTypeId = await findSleepTypeId();
      if (sleepTypeId) {
        const latestSleep = await findLatestSleep();
        // 就寝時刻: 最後の睡眠の完了時刻 or 起床6時間前
        const sleepStartedAt = latestSleep?.endedAt
          ?? new Date(Date.parse(at) - 6 * 3600 * 1000).toISOString();
        const provisionalSleepId = newActivityId();
        const provisionalSleep: Activity = {
          id: provisionalSleepId,
          title: "就寝",
          body: null,
          startedAt: sleepStartedAt,
          endedAt: at,
          typeId: sleepTypeId,
          importance: "medium",
          parentId: null,
          projectIds: [],
          tagIds: [],
          payments: [],
          orderIndex: 0,
          startedAtEstimated: true,
          createdAt: at,
          updatedAt: at,
        };
        session.originals.set(provisionalSleepId, null);
        await db().activities.add(provisionalSleep);
      }
    }

    // 前デイリーを完了して今日を作成（連続 = 同じ Separator を共有）
    return completePrevAndCreateNew(at, session, prevDaily, true, displayDate);
  }

  // 前デイリーなし（初回またはすでに完了済み）: 睡眠を完了して今日を作成
  if (sleepId) {
    if (!session.originals.has(sleepId)) {
      const existing = await db().activities.get(sleepId);
      session.originals.set(sleepId, existing ?? null);
    }
    await db().activities.update(sleepId, { endedAt: at, updatedAt: at });
  } else {
    // 睡眠なし: 暫定睡眠を作成
    const sleepTypeId = await findSleepTypeId();
    if (sleepTypeId) {
      const provisionalSleepId = newActivityId();
      const provisionalSleep: Activity = {
        id: provisionalSleepId,
        title: "就寝",
        body: null,
        startedAt: new Date(Date.parse(at) - 6 * 3600 * 1000).toISOString(),
        endedAt: at,
        typeId: sleepTypeId,
        importance: "medium",
        parentId: null,
        projectIds: [],
        tagIds: [],
        payments: [],
        orderIndex: 0,
        startedAtEstimated: true,
        createdAt: at,
        updatedAt: at,
      };
      session.originals.set(provisionalSleepId, null);
      await db().activities.add(provisionalSleep);
    }
  }

  return completePrevAndCreateNew(at, session, null, false, displayDate);
}

/**
 * ①固定時刻モード用のデイリー開始関数。
 * 固定時刻で開始境界 Separator を明示生成し、デイリーを作成する。
 * 睡眠連動は行わない（source: "fixedTime"）。
 * 前のデイリー（未完了）があれば、同じ Separator で終了境界を設定して連続させる。
 *
 * @param params.at - 開始境界の ISO 日時文字列（固定時刻）
 * @param session - ロールバック用セッション
 */
export async function startDayByFixedTime(
  params: { at: string },
  session: DrawerSession,
): Promise<DailyId> {
  const { at } = params;

  const startSeparatorId = await createSeparatorTracked(at, session, "fixedTime");

  // 前のデイリー（未完了）があれば完了させる（連続）
  const prevDaily = await findPrevOngoingDaily();
  if (prevDaily && prevDaily.endSeparatorId === null) {
    if (!session.originalDailies.has(prevDaily.id)) {
      session.originalDailies.set(prevDaily.id, prevDaily);
    }
    await db().dailies.update(prevDaily.id, {
      endSeparatorId: startSeparatorId,
      updatedAt: at,
    });
  }

  const displayDate = initialDisplayDate(at);
  const daily: Daily = {
    id: newDailyId(),
    body: null,
    tagIds: [],
    startSeparatorId,
    endSeparatorId: null,
    displayStartDate: displayDate,
    displayEndDate: displayDate,
    createdAt: at,
    updatedAt: at,
  };
  session.originalDailies.set(daily.id, null);
  await db().dailies.add(daily);
  return daily.id;
}

/**
 * ダッシュボードからのデイリー完了操作。
 * `share=true`: 次デイリーの startSeparatorId を共有（連続）。
 * `share=false` or なし: 新規 Separator で完了（gap）。
 * 投げるエラー: 指定された dailyId が存在しない場合 Error を投げる。
 */
export async function completeDaily(
  params: { dailyId: DailyId; at: string; share?: boolean },
  session: DrawerSession,
): Promise<void> {
  const { dailyId, at, share } = params;

  const daily = await db().dailies.get(dailyId);
  if (!daily) throw new Error(`Daily not found: ${dailyId}`);

  // 既に完了済みの場合はスキップ
  if (daily.endSeparatorId !== null) return;

  let endSeparatorId: SeparatorId;

  if (share) {
    // 次デイリーを探して startSeparatorId を共有
    const nextDailies = await db().dailies
      .filter((d) => d.startSeparatorId !== null && d.id !== dailyId)
      .toArray();
    const next = nextDailies.find((d) => {
      const sep = d.startSeparatorId;
      return sep !== null;
    });
    if (next?.startSeparatorId) {
      endSeparatorId = next.startSeparatorId;
    } else {
      endSeparatorId = await createSeparatorTracked(at, session);
    }
  } else {
    endSeparatorId = await createSeparatorTracked(at, session);
  }

  if (!session.originalDailies.has(dailyId)) {
    session.originalDailies.set(dailyId, daily);
  }
  await db().dailies.update(dailyId, { endSeparatorId, updatedAt: at });
}
