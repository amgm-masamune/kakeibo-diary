import type { Meta, StoryObj } from "@storybook/react";
import { DailySummary } from "./DailySummary";

const meta: Meta<typeof DailySummary> = {
  title: "Daily/DailySummary",
  component: DailySummary,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(S) => <div className="sb-phone"><S/></div>],
};
export default meta;
type Story = StoryObj<typeof DailySummary>;

export const Kamakura: Story = {
  args: {
    title: "鎌倉旅行1日目 ・ 曇りのち晴れ 21°",
    note: "鎌倉旅行1日目。曇りのち晴れ。歩き疲れたけど、温泉でリセット。",
    wakeLabel: "06:50",
    endLabel: "翌 01:00",
    activityCount: 11,
    totalSpent: 7130,
    sleepLabel: "6h 50m",
  },
};

export const InProgress: Story = {
  args: {
    title: "今日のページ",
    note: null,
    wakeLabel: "07:10",
    endLabel: "—",
    activityCount: 3,
    totalSpent: 0,
    sleepLabel: "—",
  },
};
