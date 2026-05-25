import type { Meta, StoryObj } from "@storybook/react";
import { useHydrateAtoms } from "jotai/utils";
import { ActivityDrawer } from "./ActivityDrawer";
import { drawerActivityAtom } from "@/state/ui";
import {
  FX_ACTIVITIES,
  FX_LABEL_MAP,
  FX_PROJECT_MAP,
  FX_TAG_MAP,
  FX_TYPE_MAP,
} from "@/components/stories/fixtures";

const meta: Meta<typeof ActivityDrawer> = {
  title: "Drawer/ActivityDrawer",
  component: ActivityDrawer,
  parameters: { layout: "fullscreen", nextjs: { appDirectory: true } },
  decorators: [(S) => <div className="sb-phone" style={{ position: "relative", height: 800 }}><S/></div>],
};
export default meta;
type Story = StoryObj<typeof ActivityDrawer>;

function OpenWith({ activityIdHint }: { activityIdHint: string }) {
  const activity = FX_ACTIVITIES.find((a) => a.id.toString().includes(activityIdHint))!;
  useHydrateAtoms([[drawerActivityAtom, activity]]);
  return (
    <ActivityDrawer
      activityTypesById={FX_TYPE_MAP}
      projectsById={FX_PROJECT_MAP}
      tagsById={FX_TAG_MAP}
      paymentLabelsById={FX_LABEL_MAP}
    />
  );
}

export const PurchaseDetail: Story = {
  render: () => <OpenWith activityIdHint="bonsai" />,
};
export const OnsenDetail: Story = {
  render: () => <OpenWith activityIdHint="onsen" />,
};
