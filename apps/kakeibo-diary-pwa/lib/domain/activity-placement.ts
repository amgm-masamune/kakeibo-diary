import type { Activity, ActivityId } from "./types";

/**
 * 自己親・循環する親設定を拒否する純関数。
 * 違反時は Error を throw。
 * @param activityId 対象アクティビティID
 * @param nextParentId 設定しようとする parentId（null/undefined なら無検証）
 * @param byId 全アクティビティの ID→Activity マップ
 */
export function assertNoParentCycle(
  activityId: ActivityId,
  nextParentId: ActivityId | null | undefined,
  byId: Map<ActivityId, Activity>,
): void {
  if (nextParentId == null) return;

  if (nextParentId === activityId) {
    throw new Error(`アクティビティ ${activityId} を自身の親に設定することはできません。`);
  }

  let p: ActivityId | null = nextParentId;
  while (p !== null) {
    const parent = byId.get(p);
    if (!parent) break;
    if (parent.parentId === activityId) {
      throw new Error(
        `アクティビティ ${activityId} の親に ${nextParentId} を設定すると循環参照になります。`,
      );
    }
    p = parent.parentId;
  }
}
