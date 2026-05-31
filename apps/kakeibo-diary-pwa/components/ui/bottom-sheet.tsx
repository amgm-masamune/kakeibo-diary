"use client";

import { clsx } from "clsx";
import type React from "react";
import { useState, useEffect } from "react";
import { IconClose } from "@/components/icons/Icon";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  maxHeight?: string;
  children?: React.ReactNode;
}

/**
 * 汎用ボトムシートコンポーネント。
 * CSS トランジションで translateY アニメーションを行う。
 * open=false のときはオーバーレイの pointer-events を none にして操作を素通りさせる。
 */
/**
 * 閉じたあとのアンマウントタイミング（ms）。
 * --duration-slow のアニメーション完了後にコンテンツを DOM から取り除く。
 * これにより閉じている BottomSheet のコンテンツがテスト等から検索されなくなる。
 */
const UNMOUNT_DELAY_MS = 350;

export function BottomSheet({
  open,
  onClose,
  title,
  maxHeight = "85dvh",
  children,
}: BottomSheetProps): React.ReactElement {
  // アニメーション完了後にアンマウントするためのフラグ
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
    } else {
      const t = setTimeout(() => setMounted(false), UNMOUNT_DELAY_MS);
      return () => clearTimeout(t);
    }
  }, [open]);

  return (
    <>
      {/* Overlay */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={clsx(
          "fixed inset-0 bg-black/[0.36] z-40",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
        )}
        style={{
          backdropFilter: open ? "blur(2px)" : "none",
          WebkitBackdropFilter: open ? "blur(2px)" : "none",
          transition: "opacity var(--duration-base) var(--ease-out), backdrop-filter var(--duration-base) var(--ease-out)",
        }}
      />

      {/* Sheet panel */}
      <div
        className={clsx(
          "fixed inset-x-0 bottom-0 flex justify-center items-end z-50",
          open ? "pointer-events-auto" : "pointer-events-none",
        )}
      >
        <div
          aria-hidden={!open || undefined}
          className={clsx(
            "w-full max-w-3xl bg-surface rounded-t-3xl shadow-lg flex flex-col overflow-hidden",
            open ? "translate-y-0" : "translate-y-full",
          )}
          style={{
            maxHeight,
            visibility: open ? "visible" : "hidden",
            transition: open
              ? "transform var(--duration-slow) var(--ease-out), visibility 0ms"
              : "transform var(--duration-slow) var(--ease-out), visibility 0ms linear var(--duration-slow)",
            paddingBottom: "env(safe-area-inset-bottom, 0px)",
          }}
        >
          {/* Handle bar */}
          <div className="flex justify-center pt-2.5 pb-1 shrink-0">
            <div className="w-9 h-1 rounded-pill bg-border-strong" />
          </div>

          {/* Header with title */}
          {title !== undefined && (
            <div className="flex items-center justify-between px-4 pt-2 pb-3 shrink-0">
              <h2 className="m-0 text-lg font-bold text-text-primary leading-snug">
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="閉じる"
                className="w-8 h-8 rounded-full flex items-center justify-center bg-surface-sunken text-text-secondary shrink-0"
              >
                <IconClose size={16} />
              </button>
            </div>
          )}

          {/* Close button without title */}
          {title === undefined && (
            <div className="flex justify-end px-4 pt-1 shrink-0">
              <button
                type="button"
                onClick={onClose}
                aria-label="閉じる"
                className="w-8 h-8 rounded-full flex items-center justify-center bg-surface-sunken text-text-secondary"
              >
                <IconClose size={16} />
              </button>
            </div>
          )}

          {/* Content — mounted フラグで閉じたあとにアンマウント */}
          <div className="overflow-y-auto flex-1">{mounted ? children : null}</div>
        </div>
      </div>
    </>
  );
}
