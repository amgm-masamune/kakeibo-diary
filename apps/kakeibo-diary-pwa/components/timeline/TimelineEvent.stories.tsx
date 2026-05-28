import type { Meta, StoryObj } from "@storybook/react-vite";
import { TimelineEvent } from "./TimelineEvent";

const meta = {
  title: "Timeline/TimelineEvent",
  component: TimelineEvent,
  parameters: { layout: "centered" },
} satisfies Meta<typeof TimelineEvent>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 起床イベント。 */
export const Wake: Story = {
  args: {
    kind: "wake",
    time: "06:30",
  },
};

/** 就寝イベント。 */
export const Sleep: Story = {
  args: {
    kind: "sleep",
    time: "23:45",
  },
};

/** label プロパティは EventMarker 側で無視され、kind から固定ラベルを表示する。 */
export const WithLabel: Story = {
  args: {
    kind: "wake",
    time: "07:00",
    label: "カスタムラベル（無視される）",
  },
};

/** 起床・就寝を縦に並べた全幅表示確認。 */
export const Pair: StoryObj = {
  name: "起床・就寝ペア",
  render: () => (
    <div className="w-80">
      <TimelineEvent kind="wake" time="06:30" />
      <div className="my-2 px-2 text-text-tertiary text-body-sm text-center">（活動時間）</div>
      <TimelineEvent kind="sleep" time="23:45" />
    </div>
  ),
};
