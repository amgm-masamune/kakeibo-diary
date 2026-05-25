import type { Meta, StoryObj } from "@storybook/react";
import { useHydrateAtoms } from "jotai/utils";
import { CompleteModal } from "./CompleteModal";
import { completeModalOpenAtom, drawerActivityAtom } from "@/state/ui";
import { FX_ACTIVITIES } from "@/components/stories/fixtures";

const meta: Meta<typeof CompleteModal> = {
  title: "Drawer/CompleteModal",
  component: CompleteModal,
  parameters: { layout: "fullscreen" },
  decorators: [(S) => <div className="sb-phone" style={{ position: "relative", height: 600 }}><S/></div>],
};
export default meta;
type Story = StoryObj<typeof CompleteModal>;

function Hydrate() {
  useHydrateAtoms([
    [completeModalOpenAtom, true],
    [drawerActivityAtom, FX_ACTIVITIES[0]],
  ]);
  return <CompleteModal />;
}

export const Open: Story = { render: () => <Hydrate /> };
