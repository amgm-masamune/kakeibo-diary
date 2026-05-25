import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Sheet } from "./Sheet";

const meta: Meta<typeof Sheet> = {
  title: "UI/Sheet",
  component: Sheet,
  parameters: { layout: "fullscreen" },
};
export default meta;
type Story = StoryObj<typeof Sheet>;

export const Toggle: Story = {
  render: () => {
    const Demo = () => {
      const [open, setOpen] = useState(true);
      return (
        <div className="sb-phone">
          <button className="m-4 px-3 py-2 rounded-md bg-accent-500 text-white" onClick={() => setOpen(true)}>開く</button>
          <Sheet open={open} onClose={() => setOpen(false)} maxWidth={390}>
            <div className="px-4 pb-8">
              <h3 className="font-display text-[18px] font-semibold">ボトムシート</h3>
              <p className="text-body-sm text-ink-3 mt-2">スクリムをタップ、または ESC で閉じます。</p>
            </div>
          </Sheet>
        </div>
      );
    };
    return <Demo />;
  },
};
