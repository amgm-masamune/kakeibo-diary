import type { Payment } from "./types";

const MS_PER_DAY = 86_400_000;

function parseDateOnly(yyyymmdd: string): number {
  return Date.parse(yyyymmdd + "T00:00:00.000Z");
}

function daysInclusive(fromIso: string, untilIso: string): number {
  return Math.floor((parseDateOnly(untilIso) - parseDateOnly(fromIso)) / MS_PER_DAY) + 1;
}

/** Returns the share of `payment` allocated to a single date `dateYmd` (YYYY-MM-DD). */
export function dailyShare(payment: Payment, dateYmd: string): number {
  const d = parseDateOnly(dateYmd);
  const from = parseDateOnly(payment.appliedFrom);
  const until = parseDateOnly(payment.appliedUntil);
  if (d < from || d > until) return 0;
  const days = daysInclusive(payment.appliedFrom, payment.appliedUntil);
  return payment.amount / days;
}

/** Sum the share of multiple payments over an inclusive date range. */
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

/** Sum of Payment.amount (raw, no proration). */
export function sumAmounts(payments: Payment[]): number {
  return payments.reduce((s, p) => s + p.amount, 0);
}
