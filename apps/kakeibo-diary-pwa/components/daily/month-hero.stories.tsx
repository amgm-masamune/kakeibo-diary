import type { Meta, StoryObj } from "@storybook/react-vite";
import { MonthHero } from "./month-hero";

const meta = {
  title: "Daily/MonthHero",
  component: MonthHero,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div className="sb-phone bg-surface">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MonthHero>;

export default meta;
type Story = StoryObj<typeof meta>;

/** デフォルト表示（折りたたみ状態） */
export const Default: Story = {
  args: {
    year: 2026,
    month: 5,
    activityCount: 42,
    totalSpent: 123456,
    isExpanded: false,
    onToggle: () => {},
  },
};

/** 展開状態 */
export const Expanded: Story = {
  args: {
    year: 2026,
    month: 5,
    activityCount: 42,
    totalSpent: 123456,
    isExpanded: true,
    onToggle: () => {},
  },
};

/** 支出ゼロ */
export const ZeroSpent: Story = {
  args: {
    year: 2026,
    month: 1,
    activityCount: 0,
    totalSpent: 0,
    isExpanded: false,
    onToggle: () => {},
  },
};

/** 大きな支出額（桁区切り確認） */
export const LargeAmount: Story = {
  args: {
    year: 2026,
    month: 12,
    activityCount: 150,
    totalSpent: 9876543,
    isExpanded: false,
    onToggle: () => {},
  },
};
