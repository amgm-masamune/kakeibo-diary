"use client";
import * as React from "react";
import clsx from "clsx";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons/Icon";

export interface FabProps {
  /** When provided, the FAB is a Next.js Link. Otherwise it's a button. */
  href?: string;
  onClick?: () => void;
  icon?: IconName;
  ariaLabel: string;
  className?: string;
}

/**
 * Floating action button. Centered-bottom by default; positioning is owned by
 * the layout so this component stays presentation-only.
 */
export function Fab({ href, onClick, icon = "plus", ariaLabel, className }: FabProps) {
  const cls = clsx(
    "fixed z-30 right-5 bottom-[calc(72px+var(--safe-bottom))]",
    "w-14 h-14 rounded-full inline-flex items-center justify-center",
    "bg-accent-500 text-white shadow-lg active:scale-95 transition-transform",
    className,
  );
  if (href) {
    return (
      <Link href={href} aria-label={ariaLabel} className={cls}>
        <Icon name={icon} size={22} />
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} aria-label={ariaLabel} className={cls}>
      <Icon name={icon} size={22} />
    </button>
  );
}
