"use client";

import { useEffect, useState } from "react";
import { useSetAtom } from "jotai";
import { IconPlus, IconAddNext } from "@/components/icons/Icon";
import {
  drawerIntentAtom,
} from "@/state/ui";

interface FabProps {
  /** 「続けて追加」ボタンを表示するかどうか（今日のデータが存在する場合 true）。 */
  hasData?: boolean;
  /** href が指定されている場合、FAB はシートではなくリンクとして動作する（旧互換用）。 */
  href?: string;
  /** アクセシビリティラベル。 */
  ariaLabel?: string;
}

/**
 * 画面右下に固定される FAB（フローティングアクションボタン）と
 * 「続けて追加」ボタンをまとめて描画する。
 * FAB クリック → 新統合ドロワーを create モードで開く（anchor 自動選択なし）
 * 「続けて追加」クリック → 新統合ドロワーを continueFromLast=true で開く（anchor 自動選択あり）
 */
export function Fab({ hasData = false, ariaLabel = "記録を追加" }: FabProps): React.ReactElement {
  const setDrawerIntent = useSetAtom(drawerIntentAtom);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  function handleFabClick(): void {
    // ＋ボタン: anchor を自動選択しない（ルート作成の入口）
    setDrawerIntent({ mode: "create" });
  }

  function handleContinueClick(): void {
    // 続けて追加: findDeepestOngoing を anchor として自動選択する入口
    setDrawerIntent({ mode: "create", continueFromLast: true });
  }

  return (
    <>
      {/* 「続けて追加」ボタン — データがある場合のみ表示 */}
      {hasData && (
        <button
          type="button"
          onClick={handleContinueClick}
          aria-label="続けて追加"
          className="fixed left-1/2 -translate-x-1/2 h-11 px-5 rounded-pill text-white flex items-center justify-center gap-2 text-sm font-medium tracking-[.04em] cursor-pointer z-[25]"
          style={{
            bottom: "calc(env(safe-area-inset-bottom, 0px) + 72px)",
            background: "linear-gradient(135deg, var(--accent-600), var(--accent-500))",
            boxShadow: "0 4px 18px rgba(46,143,203,.38), 0 2px 6px rgba(46,143,203,.20)",
          }}
        >
          <IconAddNext size={15} />
          続けて追加
        </button>
      )}

      {/* FAB — 右下固定 */}
      <button
        type="button"
        onClick={handleFabClick}
        aria-label={ariaLabel}
        data-ready={ready ? "true" : "false"}
        className="fixed w-12 h-12 rounded-pill text-white flex items-center justify-center cursor-pointer shadow-accent z-30"
        style={{
          right: "max(24px, calc(50vw - 360px))",
          bottom: "calc(env(safe-area-inset-bottom, 0px) + 74px)",
          background: "linear-gradient(135deg, var(--accent-500), var(--accent-400))",
        }}
      >
        <IconPlus size={20} />
      </button>
    </>
  );
}
