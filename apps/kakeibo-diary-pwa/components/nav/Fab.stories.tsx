import type { Meta, StoryObj } from "@storybook/react-vite";
import { Fab } from "./Fab";

const meta = {
  title: "Nav/Fab",
  component: Fab,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="sb-phone h-screen bg-surface-sunken relative">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Fab>;

export default meta;
type Story = StoryObj<typeof meta>;

/** FABのみ表示（データなし）。 */
export const Default: Story = {
  args: { hasData: false },
};

/** FAB + 「続けて記録」ボタン（データあり）。 */
export const WithContinue: Story = {
  name: "続けて記録ボタンあり",
  args: { hasData: true },
};

/** カスタム ariaLabel。 */
export const CustomLabel: Story = {
  name: "カスタム ariaLabel",
  args: { hasData: false, ariaLabel: "新しいアクティビティを追加" },
};
