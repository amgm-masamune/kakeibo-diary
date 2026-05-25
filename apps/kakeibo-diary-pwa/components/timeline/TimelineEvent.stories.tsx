import type { Meta, StoryObj } from "@storybook/react";
import { TimelineEvent } from "./TimelineEvent";

const meta: Meta<typeof TimelineEvent> = {
  title: "Timeline/TimelineEvent",
  component: TimelineEvent,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(S) => <div className="sb-phone" style={{ padding: "12px 16px" }}><S/></div>],
};
export default meta;
type Story = StoryObj<typeof TimelineEvent>;

export const Wake: Story = { args: { kind: "wake", label: "起床", time: "06:50" } };
export const Sleep: Story = { args: { kind: "sleep", label: "就寝", time: "25:00" } };
