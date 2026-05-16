// プロトタイプでは branded type を使わず string で統一する。
// ドメインの清浄度より、UIまでの結線を優先。
export type RecordId = string;
export type ProjectId = string;
export type ActivityId = string;
export type KindId = string;
export type TagId = string;
export type PaymentId = string;
export type SavedFilterId = string;

export const asRecordId = (s: string): RecordId => s;
export const asProjectId = (s: string): ProjectId => s;
export const asActivityId = (s: string): ActivityId => s;
export const asKindId = (s: string): KindId => s;
export const asTagId = (s: string): TagId => s;
export const asPaymentId = (s: string): PaymentId => s;

let _cuidCounter = 0;
export function cuid(): string {
  _cuidCounter += 1;
  const t = Date.now().toString(36);
  const c = _cuidCounter.toString(36).padStart(4, '0');
  const r = Math.random().toString(36).slice(2, 8);
  return `c${t}${c}${r}`;
}
