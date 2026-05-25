import type { Meta, StoryObj } from "@storybook/react";
import { AppHeader } from "./AppHeader";

const meta: Meta<typeof AppHeader> = {
  title: "Daily/AppHeader",
  component: AppHeader,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(S) => <div className="sb-phone"><S/></div>],
};
export default meta;
type Story = StoryObj<typeof AppHeader>;

export const FridayMay1: Story = {
  args: { date: "2026-05-01" },
};
export const SaturdayJun13: Story = {
  args: { date: "2026-06-13" },
};
