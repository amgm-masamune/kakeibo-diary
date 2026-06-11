import type { Activity, ActivityId } from "./types";
import { combineLocalDateTime, formatTime } from "../formatters";

/**
 * 編集中のアクティビティに対して「子アクティビティを作成」したときの、
 * 子のデフォルト開始時刻を求める（新規⑨）。
 *
 * 「リアルタイム記録か／過去の記録の追加か」で決まる:
 * - 親が進行中（`endedAt` が null）＝リアルタイム記録 → 現在時刻。
 * - 親が完了済み＝過去の記録への追加 → 親の時間範囲の中に作る:
 *   - 既存の子が無ければ親の開始時刻（最初の子は親の開始から）。
 *   - 既存の子があれば最後の子（orderIndex 最大）の終了時刻。終了時刻が無ければその開始時刻。
 *
 * @param parent 親アクティビティの開始・終了時刻
 * @param children 親の既存の子アクティビティ
 * @param nowIso 現在時刻（ISO 日時文字列）
 */
export function computeChildStartedAt(
  parent: { startedAt: string; endedAt: string | null },
  children: Activity[],
  nowIso: string,
): string {
  if (parent.endedAt === null) return nowIso;
  if (children.length === 0) return parent.startedAt;
  const last = [...children].sort((a, b) => a.orderIndex - b.orderIndex).at(-1);
  if (!last) return parent.startedAt;
  return last.endedAt ?? last.startedAt;
}

/**
 * 新規アクティビティ作成時のデフォルト開始時刻を求める（新規⑩・⑫）。
 *
 * - focusedDate = today: 現在時刻（日付=今日）を返す。
 * - focusedDate = 過去日 かつ dailyStartedAt あり: dailyStartedAt を返す（新規⑩踏襲）。
 * - focusedDate = 過去日 かつ dailyStartedAt なし: 日付=focusedDate・時刻=現在時刻 を返す（新規⑫修正点）。
 *   従来は nowIso（今日の日付）を返していたが、focusedDate の日付＋現在時刻に修正する。
 */
export function computeCreateDefaultStartedAt(input: {
  focusedDate: string;
  today: string;
  dailyStartedAt: string | undefined;
  nowIso: string;
}): string {
  const { focusedDate, today, dailyStartedAt, nowIso } = input;
  if (focusedDate === today) return nowIso;
  if (dailyStartedAt) return dailyStartedAt;
  // 過去日・デイリー無し: 日付=focusedDate、時刻=現在時刻
  const nowHhmm = formatTime(nowIso);
  return combineLocalDateTime(focusedDate, nowHhmm);
}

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
