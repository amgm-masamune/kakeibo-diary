import type { Meta, StoryObj } from "@storybook/react";
import { Pill } from "./Pill";

const meta: Meta<typeof Pill> = {
  title: "UI/Pill",
  component: Pill,
  tags: ["autodocs"],
};
export default meta;

type Story = StoryObj<typeof Pill>;

export const Tag: Story = { args: { children: "#旅行" } };
export const Kind: Story = {
  args: { background: "var(--kind-sight-soft)", color: "var(--kind-sight)", children: "観光" },
};
export const Importance: Story = {
  args: { background: "var(--imp-high)", color: "#A55F1B", children: "● High" },
};
