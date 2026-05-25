"use client";
import * as React from "react";
import clsx from "clsx";

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  /** Optional aria-label for screen readers. */
  ariaLabel?: string;
  /** Use a wider sheet on larger screens; phone-first by default. */
  maxWidth?: number;
  children: React.ReactNode;
}

/**
 * A simple bottom-sheet primitive. The actual content (title, controls, etc.)
 * is composed inside `children`; this primitive owns only the scrim + slide.
 */
export function Sheet({ open, onClose, ariaLabel, maxWidth = 480, children }: SheetProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <>
      <div
        aria-hidden
        onClick={onClose}
        className={clsx(
          "fixed inset-0 z-40 bg-black/40 transition-opacity duration-200",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
        )}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        className={clsx(
          "fixed left-1/2 -translate-x-1/2 bottom-0 z-50 w-full bg-surface rounded-t-[20px] shadow-lg",
          "transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)]",
          open ? "translate-y-0" : "translate-y-full",
        )}
        style={{ maxWidth }}
      >
        <div className="flex justify-center pt-2.5 pb-1">
          <span aria-hidden className="block w-10 h-1 rounded-full bg-ink-5" />
        </div>
        {children}
      </div>
    </>
  );
}
