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

/** 週モード（前/次は左右矢印） */
export const WeekMode: Story = {
  args: {
    year: 2026,
    month: 5,
    activityCount: 42,
    totalSpent: 123456,
    mode: "week",
    onPrev: () => {},
    onNext: () => {},
    onToday: () => {},
  },
};

/** 月モード（前/次は上下矢印） */
export const MonthMode: Story = {
  args: {
    year: 2026,
    month: 5,
    activityCount: 42,
    totalSpent: 123456,
    mode: "month",
    onPrev: () => {},
    onNext: () => {},
    onToday: () => {},
  },
};

/** 支出ゼロ */
export const ZeroSpent: Story = {
  args: {
    year: 2026,
    month: 1,
    activityCount: 0,
    totalSpent: 0,
    mode: "week",
    onPrev: () => {},
    onNext: () => {},
    onToday: () => {},
  },
};

/** 大きな支出額（桁区切り確認） */
export const LargeAmount: Story = {
  args: {
    year: 2026,
    month: 12,
    activityCount: 150,
    totalSpent: 9876543,
    mode: "month",
    onPrev: () => {},
    onNext: () => {},
    onToday: () => {},
  },
};
