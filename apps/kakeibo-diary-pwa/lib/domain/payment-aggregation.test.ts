import { describe, it, expect } from "vitest";
import { dailyShare, totalInRange } from "./payment-aggregation";
import type { Payment, PaymentLabelId } from "./types";

const lid = (s: string) => s as PaymentLabelId;

function payment(p: Partial<Payment> & { amount: number }): Payment {
  return {
    amount: p.amount,
    labelId: p.labelId ?? null,
    paidAt: p.paidAt ?? "2026-05-01",
    appliedFrom: p.appliedFrom ?? "2026-05-01",
    appliedUntil: p.appliedUntil ?? "2026-05-01",
  };
}

describe("dailyShare", () => {
  it("単日支払いはその日に全額", () => {
    const p = payment({ amount: 3000, appliedFrom: "2026-05-01", appliedUntil: "2026-05-01" });
    expect(dailyShare(p, "2026-05-01")).toBe(3000);
    expect(dailyShare(p, "2026-05-02")).toBe(0);
  });

  it("複数日にまたがる場合は日数で按分", () => {
    const p = payment({ amount: 3000, appliedFrom: "2026-05-01", appliedUntil: "2026-05-03" }); // 3 days
    expect(dailyShare(p, "2026-05-01")).toBe(1000);
    expect(dailyShare(p, "2026-05-02")).toBe(1000);
    expect(dailyShare(p, "2026-05-03")).toBe(1000);
    expect(dailyShare(p, "2026-04-30")).toBe(0);
  });
});

describe("totalInRange", () => {
  it("範囲内の重なり日数で計算する", () => {
    const p = payment({ amount: 3000, appliedFrom: "2026-05-01", appliedUntil: "2026-05-03" });
    // 5/2-5/4 → 重なり 2日 → 2000
    expect(totalInRange([p], "2026-05-02", "2026-05-04")).toBe(2000);
  });

  it("複数支払いを合計", () => {
    const a = payment({ amount: 600, appliedFrom: "2026-05-01", appliedUntil: "2026-05-01", labelId: lid("a") });
    const b = payment({ amount: 1500, appliedFrom: "2026-05-01", appliedUntil: "2026-05-01", labelId: lid("b") });
    expect(totalInRange([a, b], "2026-05-01", "2026-05-01")).toBe(2100);
  });
});
