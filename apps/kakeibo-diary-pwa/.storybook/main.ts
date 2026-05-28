import type { StorybookConfig } from "@storybook/react-vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "url";
import path, { dirname } from "path";

const dirname = path.dirname(fileURLToPath(import.meta.url));

const config: StorybookConfig = {
  stories: ["../components/**/*.stories.@(ts|tsx|mdx)"],
  addons: [getAbsolutePath("@storybook/addon-docs")],
  framework: { name: getAbsolutePath("@storybook/react-vite"), options: {} },
  staticDirs: ["../public"],

  viteFinal: async (config) => {
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      "next/link": path.resolve(dirname, "./next-stubs.tsx"),
      "next/navigation": path.resolve(dirname, "./next-stubs.tsx"),
      "@": path.resolve(dirname, ".."),
    };

    // 自動 JSX ランタイムを使う React プラグインが設定されていることを確認する。
    const hasReactPlugin = (config.plugins ?? []).some(
      (p) => p && typeof p === "object" && "name" in p && (p as { name: string }).name === "vite:react-babel",
    );
    if (!hasReactPlugin) {
      config.plugins = [
        ...(config.plugins ?? []),
        react({ jsxRuntime: "automatic" }),
      ];
    }

    return config;
  }
};

export default config;

function getAbsolutePath(value: string): any {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}
