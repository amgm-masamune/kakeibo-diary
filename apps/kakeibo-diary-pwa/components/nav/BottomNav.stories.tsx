import type { Meta, StoryObj } from "@storybook/react";
import { BottomNav } from "./BottomNav";

const meta: Meta<typeof BottomNav> = {
  title: "Nav/BottomNav",
  component: BottomNav,
  parameters: { layout: "fullscreen", nextjs: { appDirectory: true } },
  decorators: [(S) => <div className="sb-phone" style={{ position: "relative", height: 200 }}><S/></div>],
};
export default meta;
type Story = StoryObj<typeof BottomNav>;

export const Default: Story = {};
