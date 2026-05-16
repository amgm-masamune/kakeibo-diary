"use client";

import type { Payment } from "@/lib/types";
import { formatAmount } from "@/lib/formatters";

interface Props {
  payments: Payment[];
}

const palette = [
  "#2E8FCB",
  "#5FC8B7",
  "#FFA76B",
  "#A285D8",
  "#F5C242",
  "#FF7A6B",
  "#7A8FE0",
  "#9DBF6E",
];

export function PaymentBar({ payments }: Props) {
  const total = payments.reduce((s, p) => s + p.amount, 0);
  if (total === 0) {
    return (
      <div className="rounded-md border border-dashed border-border bg-bg/40 p-3 text-center text-[12px] text-text-tertiary">
        支払いはありません
      </div>
    );
  }
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
          支払い合計
        </span>
        <span className="font-mono-num text-[22px] font-bold text-accent-700">
          {formatAmount(total)}
        </span>
      </div>
      <div className="mt-2 flex h-3 overflow-hidden rounded-pill">
        {payments.map((p, i) => (
          <div
            key={p.id}
            title={`${p.label} ${formatAmount(p.amount)}`}
            style={{
              width: `${(p.amount / total) * 100}%`,
              backgroundColor: palette[i % palette.length],
            }}
          />
        ))}
      </div>
      <ul className="mt-2 space-y-1">
        {payments.map((p, i) => (
          <li key={p.id} className="flex items-center justify-between gap-2 text-[13px]">
            <span className="flex items-center gap-2">
              <span
                className="inline-block h-2 w-2 rounded-sm"
                style={{ backgroundColor: palette[i % palette.length] }}
              />
              <span className="text-text-secondary">{p.label}</span>
            </span>
            <span className="font-mono-num text-text-primary">
              {formatAmount(p.amount)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
