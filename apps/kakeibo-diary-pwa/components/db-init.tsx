"use client";

import { useEffect } from "react";
import { seedIfEmpty } from "@/lib/seed";

/**
 * アプリ起動時に IndexedDB のマスタデータが空であれば初期データを投入する。
 * DOM を描画しない副作用専用コンポーネント。
 */
export function DbInit() {
  useEffect(() => {
    seedIfEmpty();
  }, []);

  return null;
}
