import { db } from "./index";
import { newActivityPresetId } from "@/lib/domain/ids";
import type { Activity, ActivityPreset, ActivityPresetId } from "@/lib/domain/types";

/**
 * ActivityPreset の一覧を orderIndex 昇順で返す。
 */
export async function listActivityPresets(): Promise<ActivityPreset[]> {
  return db().activityPresets.orderBy("orderIndex").toArray();
}

/**
 * よく使うプリセットを最大 limit 件返す。
 * 並び順: orderIndex 昇順 → usageCount 降順 → lastUsedAt 降順
 */
export async function listTopPresets(limit = 12): Promise<ActivityPreset[]> {
  const all = await db().activityPresets.orderBy("orderIndex").toArray();
  const sorted = all.sort((a, b) => {
    if (a.orderIndex !== b.orderIndex) return a.orderIndex - b.orderIndex;
    if (b.usageCount !== a.usageCount) return b.usageCount - a.usageCount;
    const aAt = a.lastUsedAt ?? "";
    const bAt = b.lastUsedAt ?? "";
    return bAt.localeCompare(aAt);
  });
  return sorted.slice(0, limit);
}

/**
 * プリセットを新規作成してIDを返す。
 */
export async function createActivityPreset(
  input: Omit<ActivityPreset, "id" | "createdAt" | "updatedAt">,
): Promise<ActivityPresetId> {
  const now = new Date().toISOString();
  const id = newActivityPresetId();
  const preset: ActivityPreset = { ...input, id, createdAt: now, updatedAt: now };
  await db().activityPresets.add(preset);
  return id;
}

/**
 * プリセットを部分更新する。
 */
export async function updateActivityPreset(
  id: ActivityPresetId,
  patch: Partial<ActivityPreset>,
): Promise<void> {
  await db().activityPresets.update(id, { ...patch, updatedAt: new Date().toISOString() });
}

/**
 * プリセットを削除する。
 */
export async function deleteActivityPreset(id: ActivityPresetId): Promise<void> {
  await db().activityPresets.delete(id);
}

/**
 * プリセットの使用回数をインクリメントし、最終使用日時を更新する。
 */
export async function bumpPresetUsage(id: ActivityPresetId): Promise<void> {
  const preset = await db().activityPresets.get(id);
  if (!preset) return;
  const now = new Date().toISOString();
  await db().activityPresets.update(id, {
    usageCount: preset.usageCount + 1,
    lastUsedAt: now,
    updatedAt: now,
  });
}

/**
 * アクティビティからプリセットを作成してIDを返す。
 */
export async function createPresetFromActivity(
  activity: Activity,
  name: string,
): Promise<ActivityPresetId> {
  const now = new Date().toISOString();
  const id = newActivityPresetId();
  const durationMinutes =
    activity.endedAt
      ? Math.round((Date.parse(activity.endedAt) - Date.parse(activity.startedAt)) / 60000)
      : undefined;
  const allPresets = await db().activityPresets.toArray();
  const maxIndex = allPresets.reduce((m, p) => Math.max(m, p.orderIndex), -1);
  const preset: ActivityPreset = {
    id,
    name,
    title: activity.title,
    typeId: activity.typeId ?? undefined,
    projectIds: [...activity.projectIds],
    importance: activity.importance,
    defaultDurationMinutes: durationMinutes,
    isPaymentPreset: activity.payments.length > 0,
    orderIndex: maxIndex + 1,
    usageCount: 0,
    isUserDefined: true,
    createdAt: now,
    updatedAt: now,
  };
  await db().activityPresets.add(preset);
  return id;
}
