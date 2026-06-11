import type { Meta, StoryObj } from "@storybook/react-vite";
import { MonthCalendar } from "./month-calendar";

const meta = {
  title: "Daily/MonthCalendar",
  component: MonthCalendar,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div className="sb-phone bg-surface">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MonthCalendar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 2026年5月（月曜始まり月、今日=27日、選択=27日） */
export const Default: Story = {
  args: {
    year: 2026,
    month: 5,
    selectedDate: "2026-05-27",
    today: "2026-05-27",
    dotCountByDay: {
      1: 2,
      5: 1,
      10: 3,
      15: 2,
      20: 5,
      27: 1,
    },
    onSelect: () => {},
  },
};

/** 別の日が選択された状態 */
export const OtherDateSelected: Story = {
  args: {
    year: 2026,
    month: 5,
    selectedDate: "2026-05-15",
    today: "2026-05-27",
    dotCountByDay: {
      1: 2,
      15: 3,
      27: 1,
    },
    onSelect: () => {},
  },
};

/** 月初日が日曜（2026年2月）- オフセット確認 */
export const FebruaryStartsSunday: Story = {
  args: {
    year: 2026,
    month: 2,
    selectedDate: "2026-02-01",
    today: "2026-05-27",
    dotCountByDay: {
      3: 1,
      14: 2,
      28: 1,
    },
    onSelect: () => {},
  },
};

/** アクティビティなし */
export const NoDots: Story = {
  args: {
    year: 2026,
    month: 5,
    selectedDate: "2026-05-27",
    today: "2026-05-27",
    dotCountByDay: {},
    onSelect: () => {},
  },
};

/** 月曜始まり（weekStart=1） */
export const MondayStart: Story = {
  args: {
    year: 2026,
    month: 5,
    selectedDate: "2026-05-27",
    today: "2026-05-27",
    dotCountByDay: { 1: 2, 15: 3, 27: 1 },
    weekStart: 1,
    onSelect: () => {},
  },
};

/** 土曜始まり（weekStart=6） */
export const SaturdayStart: Story = {
  args: {
    year: 2026,
    month: 5,
    selectedDate: "2026-05-27",
    today: "2026-05-27",
    dotCountByDay: { 1: 2, 15: 3, 27: 1 },
    weekStart: 6,
    onSelect: () => {},
  },
};
