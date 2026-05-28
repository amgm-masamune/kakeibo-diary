"use client";

import { useEffect } from "react";

/**
 * PWA サービスワーカーを登録するコンポーネント。
 * DOM を描画しない副作用専用コンポーネント。
 * ブラウザが Service Worker API を持たない環境では何もしない。
 */
export function PWARegister() {
  useEffect(() => {
    if (navigator.webdriver) return;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // 登録失敗時はサイレントに無視する（オフライン機能が使えないだけで動作は継続）
      });
    }
  }, []);

  return null;
}
