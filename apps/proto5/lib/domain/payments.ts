import type { Activity, Daily, Payment, Record_ } from './types';
import { isActivity } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;

export function durationMs(fromIso: string, toIso: string): number {
  return Math.max(0, new Date(toIso).getTime() - new Date(fromIso).getTime());
}

export function intersectionMs(aFrom: string, aTo: string, bFrom: string, bTo: string): number {
  const s = Math.max(new Date(aFrom).getTime(), new Date(bFrom).getTime());
  const e = Math.min(new Date(aTo).getTime(), new Date(bTo).getTime());
  return Math.max(0, e - s);
}

export function collectDirectPayments(activityId: string, payments: Payment[]): Payment[] {
  return payments.filter((p) => p.activityId === activityId);
}

/**
 * totalPayment — レコードに紐づく金額合計。
 * 自身に直接支払いがあれば自分のみ、無ければ子孫アクティビティを集計。
 */
export function totalPayment(
  record: Record_,
  payments: Payment[],
  childrenByParent: Map<string, Record_[]>,
): number {
  if (isActivity(record)) {
    const direct = collectDirectPayments(record.id, payments);
    if (direct.length > 0) {
      return direct.reduce((s, p) => s + p.amount, 0);
    }
  }
  const children = childrenByParent.get(record.id) ?? [];
  return children.reduce((s, c) => s + totalPayment(c, payments, childrenByParent), 0);
}

export function collectAllPayments(
  record: Record_,
  payments: Payment[],
  childrenByParent: Map<string, Record_[]>,
): Payment[] {
  const acc: Payment[] = [];
  function walk(r: Record_) {
    if (isActivity(r)) {
      const direct = collectDirectPayments(r.id, payments);
      acc.push(...direct);
    }
    const children = childrenByParent.get(r.id) ?? [];
    for (const c of children) walk(c);
  }
  walk(record);
  return acc;
}

/**
 * totalPaymentInDaily — 適用期間とデイリー区間の重なり率で日割り按分。
 * 単点（from == to）は瞬間。daily 区間内なら全額、外なら 0。
 */
export function totalPaymentInDaily(record: Record_, daily: Daily, payments: Payment[], childrenByParent: Map<string, Record_[]>): number {
  const all = collectAllPayments(record, payments, childrenByParent);
  const dStart = new Date(daily.start).getTime();
  const dEnd = daily.end ? new Date(daily.end).getTime() : Number.POSITIVE_INFINITY;
  let total = 0;
  for (const p of all) {
    const from = new Date(p.appliedRange.from).getTime();
    const to = new Date(p.appliedRange.to).getTime();
    if (from === to) {
      if (from >= dStart && from < dEnd) total += p.amount;
      continue;
    }
    const overlap = Math.max(0, Math.min(to, dEnd) - Math.max(from, dStart));
    const full = Math.max(DAY_MS, to - from);
    total += p.amount * (overlap / full);
  }
  return Math.round(total);
}
