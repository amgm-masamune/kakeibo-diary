import type { Meta, StoryObj } from "@storybook/react";
import { ProjectHeader } from "./ProjectHeader";
import { FX_LABELS, FX_PROJECTS } from "@/components/stories/fixtures";

const meta: Meta<typeof ProjectHeader> = {
  title: "Timeline/ProjectHeader",
  component: ProjectHeader,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(S) => <div className="sb-phone" style={{ padding: "12px 16px" }}><S/></div>],
};
export default meta;
type Story = StoryObj<typeof ProjectHeader>;

export const Kamakura: Story = {
  args: {
    project: FX_PROJECTS.kamakura,
    fromIso: "2026-05-01T00:00:00Z",
    toIso: "2026-05-01T05:30:00Z",
    totalMinutes: 330,
    paymentTotal: 5830,
    payByLabel: [
      { label: FX_LABELS.transit, amount: 1200 },
      { label: FX_LABELS.drinks,  amount: 130 },
      { label: FX_LABELS.interior, amount: 3500 },
      { label: FX_LABELS.food, amount: 1000 },
    ],
  },
};
