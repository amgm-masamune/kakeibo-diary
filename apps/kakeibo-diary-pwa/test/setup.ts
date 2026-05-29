import "@testing-library/jest-dom/vitest";
import "fake-indexeddb/auto";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// Vitest 4 環境では @testing-library/react の自動 cleanup が機能しないため明示的に呼び出す。
afterEach(() => {
  cleanup();
});

// jsdom は scrollIntoView を実装しないため、テスト用にスタブを設定する。
window.HTMLElement.prototype.scrollIntoView = function () {};
