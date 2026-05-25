import type { Meta, StoryObj } from "@storybook/react";
import { IconButton } from "./IconButton";

const meta: Meta<typeof IconButton> = {
  title: "UI/IconButton",
  component: IconButton,
  tags: ["autodocs"],
  args: { name: "search", ariaLabel: "search" },
};
export default meta;
type Story = StoryObj<typeof IconButton>;

export const Ghost: Story = { args: { variant: "ghost" } };
export const Surface: Story = { args: { variant: "surface" } };
export const Primary: Story = { args: { variant: "primary", name: "plus", ariaLabel: "追加" } };
