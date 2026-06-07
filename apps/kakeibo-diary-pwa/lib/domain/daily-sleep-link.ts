import type { Activity, ResolvedDaily } from "./types";

/**
 * アクティビティの開始時刻が属するデイリーを返す（soft-bound 考慮）。
 *
 * 帰属条件: `D.startedAt <= activity.startedAt < (D.endedAt ?? nextDaily?.startedAt ?? +Infinity)`
 *
 * 未完了デイリー（endedAt=null）は「次のデイリーの開始まで」を暫定終端として扱う。
 * 一致するデイリーがない場合は undefined を返す。
 *
 * @param activity 帰属先を判定するアクティビティ
 * @param dailies startedAt 昇順で並んだ ResolvedDaily の配列
 */
export function dailyOfActivity(
  activity: Activity,
  dailies: readonly ResolvedDaily[],
): ResolvedDaily | undefined {
  for (let i = 0; i < dailies.length; i++) {
    const daily = dailies[i];
    const effectiveEnd = resolveEffectiveEnd(daily, dailies, i);
    if (isActivityInRange(activity.startedAt, daily.startedAt, effectiveEnd)) {
      return daily;
    }
  }
  return undefined;
}

/**
 * デイリーの実効終端時刻を返す。
 * - 完了済み（endedAt あり）: endedAt をそのまま返す
 * - 未完了（endedAt=null）: 次のデイリーの startedAt を暫定終端とする（soft-bound）
 * - 次のデイリーも無い場合: null（+Infinity 相当・全ての startedAt が範囲内）
 */
function resolveEffectiveEnd(
  daily: ResolvedDaily,
  dailies: readonly ResolvedDaily[],
  index: number,
): string | null {
  if (daily.endedAt !== null) return daily.endedAt;
  const next = dailies[index + 1];
  return next?.startedAt ?? null;
}

/**
 * activityStartedAt が [dailyStart, end) の範囲に入るか判定する。
 * end が null の場合は上限なし（+Infinity 相当）として扱う。
 */
function isActivityInRange(
  activityStartedAt: string,
  dailyStart: string,
  end: string | null,
): boolean {
  if (activityStartedAt < dailyStart) return false;
  if (end === null) return true;
  return activityStartedAt < end;
}
