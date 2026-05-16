import { getKind } from '@/lib/domain';
import type { KindId } from '@/lib/domain';

export function KindChip({ kindId, mini = false }: { kindId: KindId; mini?: boolean }) {
  const k = getKind(kindId);
  if (!k) return null;
  return (
    <span className="kind-chip" data-kind={kindId} title={k.description}>
      <span className={mini ? 'text-[0.65rem]' : ''}>{k.name}</span>
    </span>
  );
}
