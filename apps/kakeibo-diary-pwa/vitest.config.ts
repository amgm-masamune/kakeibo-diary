import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
    include: ["**/*.integration.test.tsx"],
    css: true,
    testTimeout: 15000,
    // vi.useFakeTimers() で Date のみを fake にする。
    // fake-indexeddb/Dexie は setTimeout を内部で使用するため、
    // setTimeout を fake にするとテストがハングする。
    fakeTimers: {
      toFake: ["Date"],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
      "next/link": path.resolve(__dirname, ".storybook/next-link-stub.tsx"),
      "next/navigation": path.resolve(__dirname, ".storybook/next-navigation-stub.tsx"),
    },
  },
  // dist/esm/index.js が欠損している場合に vite の preBundle エラーを回避する。
  optimizeDeps: {
    exclude: ["@testing-library/user-event"],
  },
});
