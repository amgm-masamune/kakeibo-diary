"use client";
import * as React from "react";
import clsx from "clsx";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  ariaLabel?: string;
  children: React.ReactNode;
}

export function Modal({ open, onClose, ariaLabel, children }: ModalProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div
      role="presentation"
      onClick={onClose}
      className={clsx(
        "fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-6",
        "transition-opacity duration-150",
        open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
      )}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        onClick={(e) => e.stopPropagation()}
        className={clsx(
          "w-full max-w-sm rounded-lg bg-surface shadow-lg",
          "transition-transform duration-150",
          open ? "scale-100" : "scale-95",
        )}
      >
        {children}
      </div>
    </div>
  );
}
