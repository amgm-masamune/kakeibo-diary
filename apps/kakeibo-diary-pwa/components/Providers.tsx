"use client";

import { Provider } from "jotai";

/**
 * アプリ全体の Jotai ストアを提供するプロバイダー。
 * layout.tsx のルートレベルで使用する。
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return <Provider>{children}</Provider>;
}
