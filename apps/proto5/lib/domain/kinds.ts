import type { KindId } from './ids';

export interface Kind {
  id: KindId;
  name: string;
  description: string;
  enablesPayment: boolean;
  isSleep: boolean;
  glyph: string;
}

export const KIND_PAYMENT = 'payment' as KindId;
export const KIND_MOVE = 'move' as KindId;
export const KIND_MEAL = 'meal' as KindId;
export const KIND_SLEEP = 'sleep' as KindId;

export const SYSTEM_KINDS: Kind[] = [
  {
    id: KIND_PAYMENT,
    name: '支払い',
    description: '金銭の支払いを伴う',
    enablesPayment: true,
    isSleep: false,
    glyph: '¥',
  },
  {
    id: KIND_MOVE,
    name: '移動',
    description: '移動行動',
    enablesPayment: false,
    isSleep: false,
    glyph: '行',
  },
  {
    id: KIND_MEAL,
    name: '食事',
    description: '食事',
    enablesPayment: false,
    isSleep: false,
    glyph: '飯',
  },
  {
    id: KIND_SLEEP,
    name: '睡眠',
    description: '睡眠（デイリー境界を構成）',
    enablesPayment: false,
    isSleep: true,
    glyph: '眠',
  },
];

export const KIND_BY_ID = new Map(SYSTEM_KINDS.map((k) => [k.id, k]));

export function getKind(id: KindId): Kind | undefined {
  return KIND_BY_ID.get(id);
}
