import type { Meta, StoryObj } from "@storybook/react";
import { TimeGap } from "./TimeGap";

const meta: Meta<typeof TimeGap> = {
  title: "Timeline/TimeGap",
  component: TimeGap,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(S) => <div className="sb-phone" style={{ padding: "12px 16px" }}><S/></div>],
};
export default meta;
type Story = StoryObj<typeof TimeGap>;

export const TwoHourGap: Story = {
  args: {
    fromIso: "2026-05-01T14:30:00+09:00",
    toIso:   "2026-05-01T17:00:00+09:00",
  },
};
