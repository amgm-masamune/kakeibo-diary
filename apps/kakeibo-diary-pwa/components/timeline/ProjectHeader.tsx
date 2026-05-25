"use client";
import { Icon } from "@/components/icons/Icon";
import type { PaymentLabel, Project } from "@/lib/domain/types";
import { durationShort, formatTime, formatYen } from "@/lib/formatters";

export interface ProjectHeaderProps {
  project: Project;
  /** Pre-summed start time across the block. */
  fromIso: string;
  /** Pre-summed end time across the block. */
  toIso: string;
  /** Total minutes between fromIso and toIso. */
  totalMinutes: number;
  /** Payment subtotal by label, used to draw the proportional bar. */
  payByLabel?: Array<{ label: PaymentLabel; amount: number }>;
  /** Pre-summed payment total across the block. */
  paymentTotal: number;
  onAddSub?: () => void;
}

export function ProjectHeader({
  project,
  fromIso,
  toIso,
  totalMinutes,
  payByLabel,
  paymentTotal,
  onAddSub,
}: ProjectHeaderProps) {
  return (
    <section className="mt-4 mb-1 rounded-md border border-divider bg-surface-2 px-3 pt-2.5 pb-2 shadow-sm">
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className="inline-flex items-center justify-center w-7 h-7 rounded-md font-en font-bold text-surface text-[13px]"
          style={{ background: project.color }}
        >
          {project.icon ?? project.title.slice(0, 1)}
        </span>
        <span className="font-display text-[16px] font-semibold text-ink-1">{project.title}</span>
        {onAddSub && (
          <button
            type="button"
            onClick={onAddSub}
            className="ml-auto inline-flex items-center gap-1 font-en text-[11px] font-semibold text-ink-3 hover:text-ink-1 px-2 py-1 rounded-pill bg-surface border border-divider"
          >
            <Icon name="plus" size={11} />
            サブ追加
          </button>
        )}
      </div>
      <div className="mt-1 flex items-center gap-2 font-en text-[11px] text-ink-3">
        <span className="font-semibold text-ink-2">
          {formatTime(fromIso)} – {formatTime(toIso)}
        </span>
        <span>・ {durationShort(totalMinutes)}</span>
        {paymentTotal > 0 && (
          <span className="ml-auto font-bold text-ink-1">{formatYen(paymentTotal)}</span>
        )}
      </div>
      {paymentTotal > 0 && payByLabel && payByLabel.length > 0 && (
        <div className="mt-2 h-1.5 flex rounded-full overflow-hidden bg-surface">
          {payByLabel.map(({ label, amount }) => (
            <span
              key={label.id}
              className="block h-full"
              style={{
                width: `${(amount / paymentTotal) * 100}%`,
                background: label.color ?? project.color,
              }}
            />
          ))}
        </div>
      )}
    </section>
  );
}
