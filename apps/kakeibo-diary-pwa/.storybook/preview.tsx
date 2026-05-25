import type { Preview } from "@storybook/react";
import { Provider as JotaiProvider } from "jotai";
import "../app/globals.css";
import "./preview.css";

const preview: Preview = {
  parameters: {
    layout: "centered",
    backgrounds: {
      default: "warm",
      values: [
        { name: "warm", value: "#F7F4EC" },
        { name: "white", value: "#FFFFFF" },
        { name: "dark", value: "#1F1A14" },
      ],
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
};

export default preview;
