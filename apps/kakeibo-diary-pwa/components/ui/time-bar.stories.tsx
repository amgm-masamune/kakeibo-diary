import type { Meta, StoryObj } from "@storybook/react-vite";
import { TimeBar } from "./time-bar";

const meta = {
  title: "UI/TimeBar",
  component: TimeBar,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div className="w-80 p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TimeBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 朝9時〜正午12時の TimeBar。 */
export const Morning: Story = {
  args: {
    startedAt: "2026-05-27T09:00:00",
    endedAt: "2026-05-27T12:00:00",
  },
};

/** 午後の移動（13:30〜15:45）。 */
export const Afternoon: Story = {
  args: {
    startedAt: "2026-05-27T13:30:00",
    endedAt: "2026-05-27T15:45:00",
  },
};

/** 深夜〜翌朝にまたがる睡眠（23:00〜翌7:00）。 */
export const NightToMorning: Story = {
  args: {
    startedAt: "2026-05-27T23:00:00",
    endedAt: "2026-05-28T07:00:00",
  },
};

/** endedAt=null の進行中アクティビティ。 */
export const InProgress: Story = {
  args: {
    startedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    endedAt: null,
  },
};

/** 短時間（10分）のアクティビティ。 */
export const Short: Story = {
  args: {
    startedAt: "2026-05-27T10:00:00",
    endedAt: "2026-05-27T10:10:00",
  },
};
