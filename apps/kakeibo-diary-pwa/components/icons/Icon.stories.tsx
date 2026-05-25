import type { Meta, StoryObj } from "@storybook/react";
import { Icon, type IconName } from "./Icon";

const meta: Meta<typeof Icon> = {
  title: "Icons/Icon",
  component: Icon,
  tags: ["autodocs"],
  args: { size: 24 },
};
export default meta;

type Story = StoryObj<typeof Icon>;

const names: IconName[] = [
  "plus","minus","chev-up","chev-down","chev-left","chev-right","arrow-right",
  "indent-out","indent-in","level-up","level-down",
  "pencil","check","add-sub","add-next","more","home","list",
  "folder","tag","graph","search","sun","moon","cloud","yen",
  "clock","close","reply","bowl","train","bath","book","edit",
];

export const All: Story = {
  render: (args) => (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 16 }}>
      {names.map((n) => (
        <div key={n} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, color: "var(--ink-2)" }}>
          <Icon {...args} name={n} />
          <span style={{ fontSize: 11, color: "var(--ink-3)" }}>{n}</span>
        </div>
      ))}
    </div>
  ),
};

export const Single: Story = {
  args: { name: "sun", size: 48 },
};
