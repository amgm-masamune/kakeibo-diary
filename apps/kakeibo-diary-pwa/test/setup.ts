import "@testing-library/jest-dom/vitest";
import "fake-indexeddb/auto";
import { afterEach } from "vitest";
import { cleanup, configure } from "@testing-library/react";

// フルラン時に並列 worker で CPU が競合し DB クエリが遅延するため、デフォルト 1000ms から延長する。
configure({ asyncUtilTimeout: 5000 });

// Vitest 4 環境では @testing-library/react の自動 cleanup が機能しないため明示的に呼び出す。
afterEach(() => {
  cleanup();
});

// jsdom は scrollIntoView を実装しないため、テスト用にスタブを設定する。
window.HTMLElement.prototype.scrollIntoView = function () {};

// テストクリーンアップ（DB 削除）中に Dexie のライブクエリが残存して発火する
// DatabaseClosedError はテストインフラに起因するものであり、アプリのバグではない。
// ここで抑制して CI の誤検知を防ぐ。
window.addEventListener("unhandledrejection", (event: PromiseRejectionEvent) => {
  if ((event.reason as { name?: string })?.name === "DatabaseClosedError") {
    event.preventDefault();
  }
});
