"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { db } from "@/lib/db";
import { listResolvedDailies } from "@/lib/db/dailies";
import type {
  Activity,
  ActivityId,
  ActivityType,
  Project,
  ResolvedDaily,
} from "@/lib/domain/types";

export interface DailyDataset {
  /** 現在フォーカス中の解決済みデイリー（未記録の場合は undefined）。 */
  daily: ResolvedDaily | undefined;
  /** すべてのデイリー（カレンダーのドット表示・日付ピッカー用）。 */
  allDailies: ResolvedDaily[];
  /** `daily` 内に含まれるルートレベルのアクティビティ。 */
  rootActivities: Activity[];
  /** `daily` 内のアクティビティの 子 → 親 マッピング。 */
  childrenByParent: Map<ActivityId, Activity[]>;
  /** `daily` 内のすべてのアクティビティ（ルート + 子）。 */
  allActivities: Activity[];
  activityTypesById: Map<string, ActivityType>;
  projectsById: Map<string, Project>;
}

/**
 * Daily ビューが必要とするすべてのデータを返すフック。
 * タイムラインの唯一の読み取りエントリポイント。書き込みは lib/db に集約する。
 */
export function useDailyDataset(focusedDate: string): DailyDataset {
  const dailies = useLiveQuery(() => listResolvedDailies(), []) ?? [];
  const allActivities = useLiveQuery(() => db().activities.orderBy("startedAt").toArray(), []) ?? [];
  const types = useLiveQuery(() => db().activityTypes.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db().projects.toArray(), []) ?? [];

  const activityTypesById = useMemo(() => new Map(types.map((t) => [t.id, t])), [types]);
  const projectsById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const daily = useMemo<ResolvedDaily | undefined>(
    () => dailies.find((d) => d.date === focusedDate) ?? dailies.at(-1),
    [dailies, focusedDate],
  );

  const inDaily = useMemo(() => {
    if (!daily) {
      // Daily レコードが存在しない場合は focusedDate 当日のアクティビティのみ返す
      return allActivities.filter((a) => a.startedAt.startsWith(focusedDate));
    }
    const end = daily.endedAt ?? new Date().toISOString();
    return allActivities.filter((a) => a.startedAt >= daily.startedAt && a.startedAt < end);
  }, [allActivities, daily, focusedDate]);

  const rootActivities = useMemo(() => {
    const ids = new Set(inDaily.map((a) => a.id));
    return inDaily
      .filter((a) => a.parentId === null || !ids.has(a.parentId))
      .sort((x, y) => x.startedAt.localeCompare(y.startedAt));
  }, [inDaily]);

  const childrenByParent = useMemo(() => {
    const m = new Map<ActivityId, Activity[]>();
    for (const a of inDaily) {
      if (a.parentId !== null) {
        const arr = m.get(a.parentId) ?? [];
        arr.push(a);
        m.set(a.parentId, arr);
      }
    }
    for (const arr of m.values()) arr.sort((x, y) => x.orderIndex - y.orderIndex);
    return m;
  }, [inDaily]);

  return {
    daily,
    allDailies: dailies,
    rootActivities,
    childrenByParent,
    allActivities: inDaily,
    activityTypesById,
    projectsById,
  };
}
