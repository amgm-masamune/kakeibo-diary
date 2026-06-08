"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { db } from "@/lib/db";
import { listResolvedDailies } from "@/lib/db/dailies";
import { localYmd } from "@/lib/formatters";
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
  /** DB クエリが完了したかどうか。false の間は daily=undefined がロード中を意味する。 */
  isLoaded: boolean;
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
  const rawDailies = useLiveQuery(() => listResolvedDailies(), []);
  const dailies = rawDailies ?? [];
  const allActivities = useLiveQuery(() => db().activities.orderBy("startedAt").toArray(), []) ?? [];
  const types = useLiveQuery(() => db().activityTypes.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db().projects.toArray(), []) ?? [];

  const activityTypesById = useMemo(() => new Map(types.map((t) => [t.id, t])), [types]);
  const projectsById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const daily = useMemo<ResolvedDaily | undefined>(
    () => {
      const found = dailies.find((d) => {
        if (d.displayStartDate && d.displayEndDate) {
          return d.displayStartDate <= focusedDate && focusedDate <= d.displayEndDate;
        }
        // displayStartDate がない場合: d.date または createdAt でマッチを試みる（後方互換）。
        // d.date は UTC 基準で計算されるため、JST 環境では createdAt の日付（ローカル時刻基準）と
        // 1日ずれることがある。両方でマッチを試みることで JST/UTC 両環境に対応する。
        const createdDate = d.createdAt?.slice(0, 10);
        return d.date === focusedDate || createdDate === focusedDate;
      });
      return found;
    },
    [dailies, focusedDate],
  );

  const inDaily = useMemo(() => {
    if (!daily) {
      // Daily レコードが存在しない場合は focusedDate 当日のアクティビティのみ返す
      // startedAt は UTC ISO 文字列のため、ローカル日付に変換して比較する
      return allActivities.filter((a) => localYmd(a.startedAt) === focusedDate);
    }
    const end = daily.endedAt ?? new Date().toISOString();
    const inRange = allActivities.filter((a) => a.startedAt >= daily.startedAt && a.startedAt < end);

    // 新規⑧: 起床直前の睡眠（endedAt === daily.startedAt）を起床日にも表示する。
    // 「就寝が前日以前」（ローカル日付基準で startedAt の日付 < daily.date）の睡眠のみ対象とする。
    // 同日に作成された暫定睡眠（TC-FIX-01 の起床フロー由来）は除外し、「謎の就寝マーカー」が
    // 出ないようにする。
    const inRangeIds = new Set(inRange.map((a) => a.id));
    const wakeTimeSleeps = allActivities.filter((a) => {
      if (inRangeIds.has(a.id)) return false; // 既に含まれている場合は除外
      if (!a.typeId) return false;
      const actType = activityTypesById.get(a.typeId);
      if (!actType?.isSleep) return false;
      if (a.endedAt !== daily.startedAt) return false; // 起床時刻 = デイリー開始境界と一致
      // 就寝は前日以前（ローカル日付）でなければならない
      return localYmd(a.startedAt) < daily.date;
    });

    return wakeTimeSleeps.length > 0 ? [...wakeTimeSleeps, ...inRange] : inRange;
  }, [allActivities, daily, activityTypesById, focusedDate]);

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
    isLoaded: rawDailies !== undefined,
    allDailies: dailies,
    rootActivities,
    childrenByParent,
    allActivities: inDaily,
    activityTypesById,
    projectsById,
  };
}
