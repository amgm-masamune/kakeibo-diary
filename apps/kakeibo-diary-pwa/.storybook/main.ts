import type { StorybookConfig } from "@storybook/react-vite";
import { fileURLToPath } from "url";
import path from "path";

const dirname = path.dirname(fileURLToPath(import.meta.url));

const config: StorybookConfig = {
  stories: ["../components/**/*.stories.@(ts|tsx|mdx)"],
  addons: ["@storybook/addon-essentials"],
  framework: { name: "@storybook/react-vite", options: {} },
  staticDirs: ["../public"],
  docs: { autodocs: "tag" },
  viteFinal: async (config) => {
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      // Resolve next/link and next/navigation to the local stub so Storybook
      // doesn't try to load the real Next.js server build.
      "next/link": path.resolve(dirname, "./next-stubs.tsx"),
      "next/navigation": path.resolve(dirname, "./next-stubs.tsx"),
      // Project alias parity with tsconfig "@/*" → repo src root.
      "@": path.resolve(dirname, ".."),
    };
    return config;
  },
};

export default config;
