import * as React from "react";
import clsx from "clsx";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Add a colored left accent strip (used for activity kind). */
  leftAccent?: string;
  /** Subtle inner padding control. */
  padded?: boolean;
  /** Soft shadow vs flat. */
  elevation?: "flat" | "sm" | "md";
}

export function Card({
  leftAccent,
  padded = true,
  elevation = "sm",
  className,
  style,
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={clsx(
        "relative rounded-md bg-surface border border-divider overflow-hidden",
        elevation === "sm" && "shadow-sm",
        elevation === "md" && "shadow-md",
        className,
      )}
      style={style}
      {...rest}
    >
      {leftAccent && (
        <span aria-hidden className="absolute left-0 top-0 bottom-0 w-1" style={{ background: leftAccent }} />
      )}
      <div className={clsx(padded ? "px-3 py-2.5" : "")}>{children}</div>
    </div>
  );
}
