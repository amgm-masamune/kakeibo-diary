import type { Activity, Project, Record_ } from './types';
import { isActivity, isProject } from './types';

export type HierarchyDir = 'promote' | 'demote' | 'jumpUp' | 'jumpDown';

export interface ActivityIndex {
  byId: Map<string, Activity>;
  childrenOf: Map<string | null, Activity[]>; // parentActivityId | null
}

export function buildActivityIndex(activities: Activity[]): ActivityIndex {
  const byId = new Map<string, Activity>();
  const childrenOf = new Map<string | null, Activity[]>();
  for (const a of activities) byId.set(a.id, a);
  for (const a of activities) {
    const k = a.parentActivityId ?? null;
    const arr = childrenOf.get(k) ?? [];
    arr.push(a);
    childrenOf.set(k, arr);
  }
  for (const arr of childrenOf.values()) {
    arr.sort((x, y) => new Date(x.startAt).getTime() - new Date(y.startAt).getTime());
  }
  return { byId, childrenOf };
}

/**
 * moveActivityHierarchy — 階層操作の意味論。時刻・projectIds は変更しない。
 * 戻り値：新しい parentActivityId（undefined = ルート）。
 */
export function moveActivityHierarchy(
  activity: Activity,
  dir: HierarchyDir,
  index: ActivityIndex,
): string | undefined {
  const parentId = activity.parentActivityId ?? null;
  const parent = parentId ? index.byId.get(parentId) : undefined;

  switch (dir) {
    case 'promote':
    case 'jumpUp':
    case 'jumpDown': {
      if (!parent) return activity.parentActivityId;
      return parent.parentActivityId;
    }
    case 'demote': {
      const siblings = index.childrenOf.get(parentId) ?? [];
      const ix = siblings.findIndex((s) => s.id === activity.id);
      if (ix <= 0) return activity.parentActivityId;
      const prev = siblings[ix - 1];
      return prev.id;
    }
  }
}

export function canPromote(activity: Activity): boolean {
  return !!activity.parentActivityId;
}

export function canDemote(activity: Activity, index: ActivityIndex): boolean {
  const parentId = activity.parentActivityId ?? null;
  const siblings = index.childrenOf.get(parentId) ?? [];
  const ix = siblings.findIndex((s) => s.id === activity.id);
  return ix > 0;
}

export function isFirstChild(activity: Activity, index: ActivityIndex): boolean {
  const parentId = activity.parentActivityId ?? null;
  const siblings = index.childrenOf.get(parentId) ?? [];
  return siblings[0]?.id === activity.id;
}

export function isLastChild(activity: Activity, index: ActivityIndex): boolean {
  const parentId = activity.parentActivityId ?? null;
  const siblings = index.childrenOf.get(parentId) ?? [];
  return siblings[siblings.length - 1]?.id === activity.id;
}

export function buildChildrenByRecord(records: Record_[], activities: Activity[]): Map<string, Record_[]> {
  const map = new Map<string, Record_[]>();
  for (const r of records) {
    if (isActivity(r) && r.parentActivityId) {
      pushTo(map, r.parentActivityId, r);
    }
    if (isProject(r)) {
      for (const p of r.parentProjectIds) pushTo(map, p, r);
    }
  }
  for (const a of activities) {
    for (const p of a.projectIds) pushTo(map, p, a);
  }
  return map;
}

function pushTo<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const arr = map.get(key) ?? [];
  arr.push(value);
  map.set(key, arr);
}
