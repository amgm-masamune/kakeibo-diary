import { db } from "./index";
import { newActivityId } from "@/lib/domain/ids";
import {
  resolveTimeConstraints,
  type TimeUpdate,
} from "@/lib/domain/activity-constraints";
import type {
  Activity,
  ActivityId,
} from "@/lib/domain/types";
import type { ActivityDraft } from "@/lib/domain/tag-presets";

export async function listActivitiesInRange(fromIso: string, untilIso: string): Promise<Activity[]> {
  return db()
    .activities.where("startedAt")
    .between(fromIso, untilIso, true, true)
    .toArray();
}

export async function listAllActivities(): Promise<Activity[]> {
  return db().activities.orderBy("startedAt").toArray();
}

export async function getActivity(id: string): Promise<Activity | undefined> {
  return db().activities.get(id);
}

export async function listChildren(parentId: ActivityId): Promise<Activity[]> {
  return db().activities.where("parentId").equals(parentId).sortBy("orderIndex");
}

/** Returns the chain of ancestors: [parent, grandparent, ...]. */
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

/** Returns siblings under the same parent, sorted by orderIndex. */
export async function loadSiblings(activity: Activity): Promise<Activity[]> {
  if (activity.parentId === null) {
    return db().activities.where("parentId").equals("ROOT").sortBy("orderIndex");
  }
  return db().activities.where("parentId").equals(activity.parentId).sortBy("orderIndex");
}

interface SaveInput {
  draft: ActivityDraft;
  /** Optional: explicit order index. If undefined: append. */
  orderIndex?: number;
}

export async function saveActivityDraft(input: SaveInput): Promise<ActivityId> {
  const { draft } = input;
  const isNew = draft.id === null;
  const id = (draft.id ?? newActivityId()) as ActivityId;
  const nowIso = new Date().toISOString();

  let orderIndex = input.orderIndex ?? 0;

  return db().transaction("rw", db().activities, async () => {
    // Compute orderIndex if appending
    if (input.orderIndex === undefined) {
      const lastSibling = await db()
        .activities.where("parentId")
        .equals(draft.parentId ?? "ROOT")
        .sortBy("orderIndex");
      orderIndex = (lastSibling.at(-1)?.orderIndex ?? -1) + 1;
    }

    // Build current activity row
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
      payments: draft.payments.map((p) => ({ ...p })),
      orderIndex: existing?.orderIndex ?? orderIndex,
      createdAt: existing?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };

    // Resolve time constraints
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

    // Persist any pending children that the user kept (commit phase).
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
    // detach children up to parent
    const a = await db().activities.get(id);
    const newParent = a?.parentId ?? null;
    for (const c of children) {
      await db().activities.update(c.id, { parentId: newParent });
    }
    await db().activities.delete(id);
  });
}

/** Adjust a child's parent (used by tree manipulation). */
export async function reparent(activityId: ActivityId, newParentId: ActivityId | null): Promise<void> {
  await db().activities.update(activityId, { parentId: newParentId });
}

export type { TimeUpdate };
