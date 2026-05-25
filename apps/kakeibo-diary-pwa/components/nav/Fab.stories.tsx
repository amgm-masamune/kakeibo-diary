import type { Meta, StoryObj } from "@storybook/react";
import { Fab } from "./Fab";

const meta: Meta<typeof Fab> = {
  title: "Nav/Fab",
  component: Fab,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen", nextjs: { appDirectory: true } },
  decorators: [(S) => <div className="sb-phone" style={{ position: "relative", height: 200 }}><S/></div>],
};
export default meta;
type Story = StoryObj<typeof Fab>;

export const Plus: Story = { args: { ariaLabel: "追加", icon: "plus" } };
