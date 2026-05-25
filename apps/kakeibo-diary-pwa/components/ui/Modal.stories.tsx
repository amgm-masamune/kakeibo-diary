import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Modal } from "./Modal";

const meta: Meta<typeof Modal> = {
  title: "UI/Modal",
  component: Modal,
  parameters: { layout: "fullscreen" },
};
export default meta;
type Story = StoryObj<typeof Modal>;

export const Toggle: Story = {
  render: () => {
    const Demo = () => {
      const [open, setOpen] = useState(true);
      return (
        <div className="sb-phone">
          <button className="m-4 px-3 py-2 rounded-md bg-accent-500 text-white" onClick={() => setOpen(true)}>開く</button>
          <Modal open={open} onClose={() => setOpen(false)}>
            <div className="p-5">
              <h3 className="font-display text-[18px] font-semibold">確認</h3>
              <p className="text-[13px] text-ink-3 mt-2">ESC または背景タップで閉じます。</p>
            </div>
          </Modal>
        </div>
      );
    };
    return <Demo />;
  },
};
