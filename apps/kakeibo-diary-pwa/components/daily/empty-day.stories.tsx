import type { Meta, StoryObj } from "@storybook/react-vite";
import { EmptyDay } from "./empty-day";

const meta = {
  title: "Daily/EmptyDay",
  component: EmptyDay,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div className="sb-phone bg-surface">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof EmptyDay>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 平日（水曜） */
export const Default: Story = {
  args: {
    date: "2026-05-27",
    onCreate: () => {},
    onOpenDailyDrawer: () => {},
  },
};

/** 日曜 */
export const Sunday: Story = {
  args: {
    date: "2026-05-24",
    onCreate: () => {},
    onOpenDailyDrawer: () => {},
  },
};

/** 土曜 */
export const Saturday: Story = {
  args: {
    date: "2026-05-30",
    onCreate: () => {},
    onOpenDailyDrawer: () => {},
  },
};
