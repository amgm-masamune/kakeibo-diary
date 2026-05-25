import type { Meta, StoryObj } from "@storybook/react";
import { TimelineView } from "./TimelineView";
import {
  FX_ACTIVITIES,
  FX_LABEL_MAP,
  FX_PROJECT_MAP,
  FX_TAG_MAP,
  FX_TYPE_MAP,
} from "@/components/stories/fixtures";

const meta: Meta<typeof TimelineView> = {
  title: "Timeline/TimelineView",
  component: TimelineView,
  parameters: { layout: "fullscreen" },
  decorators: [(S) => <div className="sb-phone" style={{ padding: "12px 0" }}><S/></div>],
};
export default meta;
type Story = StoryObj<typeof TimelineView>;

export const Default: Story = {
  args: {
    activities: FX_ACTIVITIES,
    activityTypesById: FX_TYPE_MAP,
    projectsById: FX_PROJECT_MAP,
    paymentLabelsById: FX_LABEL_MAP,
    tagsById: FX_TAG_MAP,
  },
};
