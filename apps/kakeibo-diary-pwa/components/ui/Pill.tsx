import * as React from "react";
import clsx from "clsx";

type Tone = "neutral" | "soft" | "solid";

export interface PillProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  /** When provided, overrides the background — used by activity kind pills. */
  background?: string;
  /** When provided, overrides the foreground. */
  color?: string;
}

/**
 * Small inline tag/chip. Use `background`/`color` to set a kind color,
 * or `tone="neutral"` for a quiet grey tag (e.g. `#旅行`).
 */
export function Pill({ tone = "neutral", background, color, className, style, children, ...rest }: PillProps) {
  const toneClass =
    tone === "soft" ? "bg-surface-2 text-ink-3" :
    tone === "solid" ? "bg-ink-1 text-surface" :
    "bg-surface-2 text-ink-3";
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-pill px-2 py-[2px] text-[11px] font-en font-semibold leading-none whitespace-nowrap",
        toneClass,
        className,
      )}
      style={{ background, color, ...style }}
      {...rest}
    >
      {children}
    </span>
  );
}
