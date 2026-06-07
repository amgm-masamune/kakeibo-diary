import { db, type KakeiboDB } from "./index";
import { newSeparatorId } from "@/lib/domain/ids";
import type { Separator, SeparatorId } from "@/lib/domain/types";

/**
 * Separator を新規作成して返す。
 * @param at 境界時刻（ISO 日時文字列）
 * @param source 境界の由来（任意）
 */
export async function createSeparator(
  at: string,
  source?: "fixedTime" | "wake",
): Promise<Separator> {
  const sep: Separator = {
    id: newSeparatorId(),
    at,
    source,
  };
  await db().separators.add(sep);
  return sep;
}

/**
 * Separator の境界時刻を更新する。
 * @param id 更新対象の SeparatorId
 * @param at 新しい境界時刻（ISO 日時文字列）
 */
export async function updateSeparatorAt(id: SeparatorId, at: string): Promise<void> {
  await db().separators.update(id, { at });
}

/**
 * Separator を ID で取得する。存在しない場合は undefined を返す。
 */
export async function getSeparator(id: SeparatorId): Promise<Separator | undefined> {
  return db().separators.get(id);
}

/**
 * Separator を削除する。
 * 隣接デイリーが同じ Separator を参照していないか確認してから呼ぶこと。
 */
export async function deleteSeparator(id: SeparatorId): Promise<void> {
  await db().separators.delete(id);
}

/**
 * 指定した Separator を複数のデイリー（隣接）が共有しているか確認する。
 * 2 件以上のデイリーが参照していれば共有（連続）状態と判定する。
 */
export async function isSeparatorShared(id: SeparatorId): Promise<boolean> {
  const startCount = await db().dailies.where("startSeparatorId").equals(id).count();
  if (startCount >= 2) return true;
  const endCount = await db().dailies.where("endSeparatorId").equals(id).count();
  return startCount + endCount >= 2;
}

/**
 * ②睡眠起床モードで、睡眠の起床時刻（endedAt）変更時に
 * 変更前の時刻と一致する Separator.at を新しい時刻に自動更新する。
 *
 * ①固定時刻モードでは呼ばないこと（呼び出し側で判断）。
 *
 * @param wakeAt 変更後の起床時刻（ISO 日時文字列）
 * @param prevWakeAt 変更前の起床時刻（ISO 日時文字列）
 * @param database 対象の DB インスタンス（省略時はシングルトン）
 */
export async function cascadeSleepTimeToSeparators(
  wakeAt: string,
  prevWakeAt: string,
  database: KakeiboDB = db(),
): Promise<void> {
  await database.separators
    .where("at")
    .equals(prevWakeAt)
    .modify({ at: wakeAt });
}
