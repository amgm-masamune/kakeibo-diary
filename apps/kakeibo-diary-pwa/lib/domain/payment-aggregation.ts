import type { Payment } from "./types";

const MS_PER_DAY = 86_400_000;

function parseDateOnly(yyyymmdd: string): number {
  return Date.parse(yyyymmdd + "T00:00:00.000Z");
}

function daysInclusive(fromIso: string, untilIso: string): number {
  return Math.floor((parseDateOnly(untilIso) - parseDateOnly(fromIso)) / MS_PER_DAY) + 1;
}

/** 1日分（YYYY-MM-DD）に按分した `payment` の金額を返す。 */
export function dailyShare(payment: Payment, dateYmd: string): number {
  const d = parseDateOnly(dateYmd);
  const from = parseDateOnly(payment.appliedFrom);
  const until = parseDateOnly(payment.appliedUntil);
  if (d < from || d > until) return 0;
  const days = daysInclusive(payment.appliedFrom, payment.appliedUntil);
  return payment.amount / days;
}

/** 複数の支払いを指定した日付範囲（両端含む）で按分合計する。 */
export function totalInRange(payments: Payment[], fromYmd: string, untilYmd: string): number {
  const rangeFrom = parseDateOnly(fromYmd);
  const rangeUntil = parseDateOnly(untilYmd);
  let total = 0;
  for (const p of payments) {
    const pFrom = parseDateOnly(p.appliedFrom);
    const pUntil = parseDateOnly(p.appliedUntil);
    const overlapStart = Math.max(rangeFrom, pFrom);
    const overlapEnd = Math.min(rangeUntil, pUntil);
    if (overlapEnd < overlapStart) continue;
    const overlapDays = (overlapEnd - overlapStart) / MS_PER_DAY + 1;
    const totalDays = (pUntil - pFrom) / MS_PER_DAY + 1;
    total += (p.amount * overlapDays) / totalDays;
  }
  return Math.round(total);
}

/** Payment.amount の合計（按分なし、生の合計）。 */
export function sumAmounts(payments: Payment[]): number {
  return payments.reduce((s, p) => s + p.amount, 0);
}
