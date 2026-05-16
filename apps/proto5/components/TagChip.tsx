import type { Tag } from '@/lib/domain';

export function TagChip({ tag }: { tag: Tag }) {
  return <span className="tag-chip">＃{tag.name}</span>;
}
