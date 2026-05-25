import type { Meta, StoryObj } from "@storybook/react";
import { Card } from "./Card";

const meta: Meta<typeof Card> = {
  title: "UI/Card",
  component: Card,
  tags: ["autodocs"],
};
export default meta;
type Story = StoryObj<typeof Card>;

export const Plain: Story = {
  args: {
    children: <div className="text-body-md">普通のカード</div>,
  },
};
export const WithAccent: Story = {
  args: {
    leftAccent: "var(--kind-onsen)",
    children: <div className="text-body-md">温泉のカード</div>,
  },
};
