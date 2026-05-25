"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { db } from "@/lib/db";
import { listResolvedDailies } from "@/lib/db/dailies";
import type {
  Activity,
  ActivityType,
  Project,
  ResolvedDaily,
} from "@/lib/domain/types";

export interface DailyDataset {
  /** Resolved daily currently in focus (or undefined when nothing recorded yet). */
  daily: ResolvedDaily | undefined;
  /** All Dailies (for the calendar dot density / day picker). */
  allDailies: ResolvedDaily[];
  /** Root-level activities falling inside `daily`. */
  rootActivities: Activity[];
  /** child -> parent mapping for the activities inside `daily`. */
  childrenByParent: Map<string, Activity[]>;
  /** All activities inside `daily` (root + children). */
  allActivities: Activity[];
  activityTypesById: Map<string, ActivityType>;
  projectsById: Map<string, Project>;
}

/**
 * Hook that returns everything the Daily view needs. It is the single
 * read-side entrypoint for the timeline; mutations stay in lib/db.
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
    if (!daily) return allActivities;
    const end = daily.endedAt ?? new Date().toISOString();
    return allActivities.filter((a) => a.startedAt >= daily.startedAt && a.startedAt < end);
  }, [allActivities, daily]);

  const rootActivities = useMemo(() => {
    const ids = new Set(inDaily.map((a) => a.id));
    return inDaily
      .filter((a) => a.parentId === null || !ids.has(a.parentId))
      .sort((x, y) => x.startedAt.localeCompare(y.startedAt));
  }, [inDaily]);

  const childrenByParent = useMemo(() => {
    const m = new Map<string, Activity[]>();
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
