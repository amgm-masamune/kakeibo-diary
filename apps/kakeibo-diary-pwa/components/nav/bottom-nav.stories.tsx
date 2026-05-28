import type { Meta, StoryObj } from "@storybook/react-vite";
import { BottomNav } from "./bottom-nav";

const meta = {
  title: "Nav/BottomNav",
  component: BottomNav,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="sb-phone h-screen bg-surface-sunken relative">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BottomNav>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * BottomNav のデフォルト表示。
 * next/navigation は Storybook スタブが "/" を返すため、「デイリー」タブがアクティブになる。
 * 各タブのリンクは実際のナビゲーションには繋がらず、表示確認用。
 */
export const Default: Story = {};
