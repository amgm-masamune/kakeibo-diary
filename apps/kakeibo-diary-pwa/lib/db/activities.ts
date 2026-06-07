import { db } from "./index";
import { newActivityId } from "@/lib/domain/ids";
import {
  resolveTimeConstraints,
  type TimeUpdate,
} from "@/lib/domain/activity-constraints";
import { assertNoParentCycle } from "@/lib/domain/activity-placement";
import type {
  Activity,
  ActivityId,
} from "@/lib/domain/types";
import type { ActivityDraft } from "@/lib/domain/tag-presets";

/** Dexie は null インデックスをクエリできないため、ルートレベルの parentId として使うセンチネル値。 */
const ROOT_PARENT_SENTINEL = "ROOT" as const;

export async function listActivitiesInRange(fromIso: string, untilIso: string): Promise<Activity[]> {
  return db()
    .activities.where("startedAt")
    .between(fromIso, untilIso, true, true)
    .toArray();
}

export async function listAllActivities(): Promise<Activity[]> {
  return db().activities.orderBy("startedAt").toArray();
}

export async function getActivity(id: ActivityId): Promise<Activity | undefined> {
  return db().activities.get(id);
}

export async function listChildren(parentId: ActivityId): Promise<Activity[]> {
  return db().activities.where("parentId").equals(parentId).sortBy("orderIndex");
}

/** 祖先チェーン [親, 祖父母, ...] を返す。 */
export async function loadAncestors(activity: Activity): Promise<Activity[]> {
  const out: Activity[] = [];
  let cur = activity.parentId;
  while (cur) {
    const a = await db().activities.get(cur);
    if (!a) break;
    out.push(a);
    cur = a.parentId;
  }
  return out;
}

/** 同一親配下の兄弟アクティビティを orderIndex でソートして返す。 */
export async function loadSiblings(activity: Activity): Promise<Activity[]> {
  if (activity.parentId === null) {
    return db().activities.where("parentId").equals(ROOT_PARENT_SENTINEL).sortBy("orderIndex");
  }
  return db().activities.where("parentId").equals(activity.parentId).sortBy("orderIndex");
}

interface SaveInput {
  draft: ActivityDraft;
  /** オプション: 明示的な順序インデックス。未指定の場合は末尾に追加する。 */
  orderIndex?: number;
}

export async function saveActivityDraft(input: SaveInput): Promise<ActivityId> {
  const { draft } = input;
  const isNew = draft.id === null;
  const id = (draft.id ?? newActivityId()) as ActivityId;
  const nowIso = new Date().toISOString();

  let orderIndex = input.orderIndex ?? 0;

  return db().transaction("rw", db().activities, async () => {
    // 親の非循環検証（自己親・循環する親を拒否）
    if (draft.parentId !== null) {
      const allActivities = await db().activities.toArray();
      const byId = new Map<ActivityId, Activity>(allActivities.map((a) => [a.id, a]));
      assertNoParentCycle(id, draft.parentId, byId);
    }

    // 末尾追加時の orderIndex を計算する
    if (input.orderIndex === undefined) {
      const lastSibling = await db()
        .activities.where("parentId")
        .equals(draft.parentId ?? ROOT_PARENT_SENTINEL)
        .sortBy("orderIndex");
      orderIndex = (lastSibling.at(-1)?.orderIndex ?? -1) + 1;
    }

    // アクティビティの行データを構築する
    const existing = isNew ? null : await db().activities.get(id);
    const activity: Activity = {
      id,
      title: draft.title,
      body: draft.body,
      startedAt: draft.startedAt,
      endedAt: draft.endedAt,
      typeId: draft.typeId,
      importance: draft.importance,
      parentId: draft.parentId,
      projectIds: [...draft.projectIds],
      tagIds: [...draft.tagIds],
      payments: draft.payments.map(({ _key: _, ...p }) => p),
      orderIndex: existing?.orderIndex ?? orderIndex,
      createdAt: existing?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };

    // 時刻制約を解決する
    const ancestors = await loadAncestors(activity);
    const siblings = await loadSiblings(activity);
    const otherSiblings = siblings.filter((s) => s.id !== id);

    const constraint = resolveTimeConstraints({
      target: activity,
      siblings: otherSiblings,
      ancestors,
    });

    if (constraint.errors.length > 0) {
      throw new Error(constraint.errors.map((e) => e.message).join("; "));
    }

    await db().activities.put(activity);

    for (const [aId, update] of constraint.updates) {
      const a = await db().activities.get(aId);
      if (!a) continue;
      const u: Partial<Activity> = {
        ...(update.startedAt !== undefined ? { startedAt: update.startedAt } : {}),
        ...(update.endedAt !== undefined ? { endedAt: update.endedAt } : {}),
        updatedAt: nowIso,
      };
      await db().activities.update(aId, u);
    }

    // ユーザーが保持した保留中の子アクティビティを永続化する（コミットフェーズ）。
    for (const child of Object.values(draft.pendingChildren)) {
      const childId = newActivityId();
      let childStart = draft.startedAt;
      let childEnd: string | null = null;
      if (child.offsetStartMinutes !== null) {
        const ms = Date.parse(draft.startedAt) + child.offsetStartMinutes * 60_000;
        childStart = new Date(ms).toISOString();
      }
      if (child.durationMinutes !== null) {
        childEnd = new Date(Date.parse(childStart) + child.durationMinutes * 60_000).toISOString();
      }
      const cAct: Activity = {
        id: childId,
        title: child.title,
        body: null,
        startedAt: childStart,
        endedAt: childEnd,
        typeId: child.typeId,
        importance: child.importance,
        parentId: id,
        projectIds: [...child.projectIds],
        tagIds: [...child.tagIds],
        payments: [],
        orderIndex: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      await db().activities.put(cAct);
    }

    return id;
  });
}

export async function completeActivity(id: ActivityId, endedAtIso: string): Promise<void> {
  await db().activities.update(id, {
    endedAt: endedAtIso,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteActivity(id: ActivityId): Promise<void> {
  const children = await db().activities.where("parentId").equals(id).toArray();
  await db().transaction("rw", db().activities, async () => {
    const a = await db().activities.get(id);
    const newParent = a?.parentId ?? null;
    for (const c of children) {
      await db().activities.update(c.id, { parentId: newParent });
    }
    await db().activities.delete(id);
  });
}

/** 子アクティビティの親を変更する（ツリー操作に使用）。 */
export async function reparent(activityId: ActivityId, newParentId: ActivityId | null): Promise<void> {
  if (newParentId !== null) {
    const allActivities = await db().activities.toArray();
    const byId = new Map<ActivityId, Activity>(allActivities.map((a) => [a.id, a]));
    assertNoParentCycle(activityId, newParentId, byId);
  }
  await db().activities.update(activityId, { parentId: newParentId });
}

export type { TimeUpdate };

// ====== DrawerSession (ロールバック用) ======

export interface DrawerSession {
  /** 書き換え前の Activity スナップショット。null = 開いた時点で存在しなかった（新規作成）。 */
  originals: Map<string, Activity | null>;
  /** 書き換え前の Daily スナップショット（デイリードロワー用）。null = 新規作成。 */
  originalDailies: Map<string, import("@/lib/domain/types").Daily | null>;
  /** 書き換え前の Separator スナップショット（デイリー境界編集用）。null = 新規作成。 */
  originalSeparators: Map<string, import("@/lib/domain/types").Separator | null>;
}

export function newDrawerSession(): DrawerSession {
  return { originals: new Map(), originalDailies: new Map(), originalSeparators: new Map() };
}

/** DrawerSession を通じて Activity を書き込む（pre-image を初回のみ保存）。 */
export async function saveActivityDraftTracked(
  input: SaveInput,
  session: DrawerSession,
): Promise<ActivityId> {
  const { draft } = input;
  const id = (draft.id ?? "") as ActivityId;

  return db().transaction("rw", db().activities, async () => {
    // pre-image スナップショット（初回のみ）
    if (id && !session.originals.has(id)) {
      const existing = await db().activities.get(id as ActivityId);
      session.originals.set(id, existing ?? null);
    }
    return saveActivityDraft(input);
  });
}

/** アクティビティを作成し pre-image として null を登録する（新規作成追跡）。 */
export async function createActivityTracked(
  input: Omit<SaveInput, "draft"> & { draft: SaveInput["draft"] },
  session: DrawerSession,
): Promise<ActivityId> {
  const id = await saveActivityDraft(input);
  if (!session.originals.has(id)) {
    session.originals.set(id, null);
  }
  return id;
}

/** アクティビティを完了させ endedAt を更新する（pre-image を保存）。 */
export async function completeActivityTracked(
  id: ActivityId,
  endedAtIso: string,
  session: DrawerSession,
): Promise<void> {
  if (!session.originals.has(id)) {
    const existing = await db().activities.get(id);
    session.originals.set(id, existing ?? null);
  }
  await db().activities.update(id, { endedAt: endedAtIso, updatedAt: new Date().toISOString() });
}

/** アクティビティを削除する（pre-image を保存）。 */
export async function deleteActivityTracked(id: ActivityId, session: DrawerSession): Promise<void> {
  if (!session.originals.has(id)) {
    const existing = await db().activities.get(id);
    session.originals.set(id, existing ?? null);
  }
  await db().activities.delete(id);
}

/** セッションをロールバックする（pre-image を DB に書き戻す）。 */
export async function rollbackSession(session: DrawerSession): Promise<void> {
  await db().transaction("rw", [db().activities, db().dailies, db().separators], async () => {
    for (const [id, original] of session.originals) {
      if (original === null) {
        await db().activities.delete(id as ActivityId);
      } else {
        await db().activities.put(original);
      }
    }
    for (const [id, original] of session.originalDailies) {
      if (original === null) {
        await db().dailies.delete(id as import("@/lib/domain/types").DailyId);
      } else {
        await db().dailies.put(original);
      }
    }
    for (const [id, original] of session.originalSeparators) {
      if (original === null) {
        await db().separators.delete(id as import("@/lib/domain/types").SeparatorId);
      } else {
        await db().separators.put(original);
      }
    }
  });
  session.originals.clear();
  session.originalDailies.clear();
  session.originalSeparators.clear();
}
