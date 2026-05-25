import type { Meta, StoryObj } from "@storybook/react";
import { ActivityCard } from "./ActivityCard";
import { FX_ACTIVITIES, FX_TAGS } from "@/components/stories/fixtures";

const meta: Meta<typeof ActivityCard> = {
  title: "Timeline/ActivityCard",
  component: ActivityCard,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(S) => <div className="sb-phone" style={{ padding: "12px 16px" }}><S/></div>],
};
export default meta;
type Story = StoryObj<typeof ActivityCard>;

export const Sightseeing: Story = {
  args: {
    activity: FX_ACTIVITIES.find((a) => a.id.toString().includes("shotengai"))!,
    kind: "sight",
    depth: 0,
    paymentTotal: 0,
    tags: [FX_TAGS.kamakura],
    isFirstRoot: false,
    isLastRoot: false,
  },
};

export const PurchaseChild: Story = {
  args: {
    activity: FX_ACTIVITIES.find((a) => a.id.toString().includes("bonsai"))!,
    kind: "pay",
    depth: 1,
    paymentTotal: 3500,
    tags: [FX_TAGS.again],
  },
};

export const Onsen: Story = {
  args: {
    activity: FX_ACTIVITIES.find((a) => a.id.toString().includes("onsen"))!,
    kind: "onsen",
    depth: 0,
    paymentTotal: 0,
    tags: [FX_TAGS.again],
  },
};

export const Incomplete: Story = {
  args: {
    activity: { ...FX_ACTIVITIES[0], endedAt: null, title: "進行中のアクティビティ" },
    kind: "rest",
    depth: 0,
    paymentTotal: 0,
  },
};
