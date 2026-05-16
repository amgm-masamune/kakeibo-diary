"use client";
import clsx from "clsx";
import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export function Button({
  variant = "secondary",
  size = "md",
  className,
  children,
  ...rest
}: Props) {
  return (
    <button
      {...rest}
      className={clsx(
        "inline-flex items-center justify-center rounded-md font-semibold transition-all duration-200",
        size === "sm" && "h-8 px-3 text-[12px]",
        size === "md" && "h-10 px-4 text-[14px]",
        size === "lg" && "h-12 px-6 text-[16px]",
        variant === "primary" &&
          "bg-gradient-primary text-white shadow-md hover:shadow-accent active:translate-y-[1px]",
        variant === "secondary" &&
          "border border-border bg-surface text-text-primary hover:bg-accent-50",
        variant === "ghost" &&
          "text-text-secondary hover:bg-accent-50 hover:text-accent-600",
        variant === "danger" &&
          "border border-[#D9534F] text-[#D9534F] hover:bg-[#D9534F]/10",
        rest.disabled && "cursor-not-allowed opacity-50",
        className,
      )}
    >
      {children}
    </button>
  );
}
