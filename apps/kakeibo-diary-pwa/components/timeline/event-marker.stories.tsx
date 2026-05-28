import type { Meta, StoryObj } from "@storybook/react-vite";
import { EventMarker } from "./event-marker";

const meta = {
  title: "Timeline/EventMarker",
  component: EventMarker,
  parameters: { layout: "centered" },
} satisfies Meta<typeof EventMarker>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 起床マーカー。 */
export const Wake: Story = {
  args: { kind: "wake", time: "06:30" },
};

/** 就寝マーカー。 */
export const Sleep: Story = {
  args: { kind: "sleep", time: "23:45" },
};

/** 幅いっぱいに表示したレイアウト確認。 */
export const FullWidth: StoryObj = {
  name: "全幅表示",
  render: () => (
    <div className="w-80">
      <EventMarker kind="wake" time="07:00" />
      <div className="my-4 text-text-secondary text-body-sm">（活動）</div>
      <EventMarker kind="sleep" time="23:00" />
    </div>
  ),
};
