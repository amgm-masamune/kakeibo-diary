import React from "react";
import type { Preview } from "@storybook/react-vite";
import { Provider as JotaiProvider } from "jotai";
import "../app/globals.css";
import "./preview.css";

const preview: Preview = {
  parameters: {
    layout: "centered",
    backgrounds: {
      options: {
        warm: { name: "warm", value: "#F7F4EC" },
        white: { name: "white", value: "#FFFFFF" },
        dark: { name: "dark", value: "#1F1A14" }
      }
    },
    controls: { expanded: true, matchers: { color: /(background|color)$/i, date: /Date$/i } },
  },

  decorators: [
    (Story) => (
      <JotaiProvider>
        <Story />
      </JotaiProvider>
    ),
  ],

  initialGlobals: {
    backgrounds: {
      value: "warm"
    }
  }
};

export default preview;
