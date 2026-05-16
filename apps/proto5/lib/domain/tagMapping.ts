import type { KindId, TagId } from './ids';
import type { TagKindMapping } from './types';

/**
 * applyTagKindMapping — タグ付与時に自動付与すべき種類IDを返す（重複除外）。
 * 既存 record.kindIds に含まれるものは除外する。マッピング変更は遡及しない。
 */
export function applyTagKindMapping(
  currentKindIds: KindId[],
  addedTagIds: TagId[],
  mappings: TagKindMapping[],
): KindId[] {
  const result = new Set<KindId>();
  const current = new Set(currentKindIds);
  for (const tid of addedTagIds) {
    const m = mappings.find((x) => x.tagId === tid);
    if (!m) continue;
    for (const k of m.kindIds) {
      if (!current.has(k)) result.add(k);
    }
  }
  return [...result];
}
