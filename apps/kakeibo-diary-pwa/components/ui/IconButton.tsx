import * as React from "react";
import clsx from "clsx";
import { Icon, type IconName } from "@/components/icons/Icon";

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  name: IconName;
  size?: number;
  /** Visual variant. */
  variant?: "ghost" | "surface" | "primary";
  ariaLabel: string;
}

export function IconButton({
  name,
  size = 16,
  variant = "ghost",
  ariaLabel,
  className,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      className={clsx(
        "inline-flex items-center justify-center w-9 h-9 rounded-pill transition-colors",
        variant === "ghost" && "text-ink-2 hover:bg-surface-2",
        variant === "surface" && "bg-surface-2 text-ink-2 border border-divider",
        variant === "primary" && "bg-accent-500 text-white shadow-md",
        className,
      )}
      {...rest}
    >
      <Icon name={name} size={size} />
    </button>
  );
}
