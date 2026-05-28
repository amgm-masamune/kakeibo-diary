import type { Meta, StoryObj } from "@storybook/react-vite";
import { WeekStrip } from "./week-strip";
import type { WeekDay } from "./week-strip";

/** テスト用の1週間データ（2026-05-25 週） */
const SAMPLE_DAYS: WeekDay[] = [
  { date: "2026-05-24", day: 24, weekday: "日", dotColors: ["life"], isToday: false },
  { date: "2026-05-25", day: 25, weekday: "月", dotColors: ["kam", "life"], isToday: false },
  { date: "2026-05-26", day: 26, weekday: "火", dotColors: [], isToday: false },
  { date: "2026-05-27", day: 27, weekday: "水", dotColors: ["life"], isToday: true },
  { date: "2026-05-28", day: 28, weekday: "木", dotColors: ["kam"], isToday: false },
  { date: "2026-05-29", day: 29, weekday: "金", dotColors: [], isToday: false },
  { date: "2026-05-30", day: 30, weekday: "土", dotColors: ["life", "kam", "univ"], isToday: false },
];

const meta = {
  title: "Daily/WeekStrip",
  component: WeekStrip,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div className="sb-phone bg-surface">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof WeekStrip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 平日（水曜）が選択された状態 */
export const Default: Story = {
  args: {
    days: SAMPLE_DAYS,
    selectedDate: "2026-05-27",
    onSelect: () => {},
  },
};

/** 日曜が選択された状態（日曜カラー確認） */
export const SundaySelected: Story = {
  args: {
    days: SAMPLE_DAYS,
    selectedDate: "2026-05-24",
    onSelect: () => {},
  },
};

/** 土曜が選択された状態（土曜カラー確認） */
export const SaturdaySelected: Story = {
  args: {
    days: SAMPLE_DAYS,
    selectedDate: "2026-05-30",
    onSelect: () => {},
  },
};

/** アクティビティドットなし */
export const NoDots: Story = {
  args: {
    days: SAMPLE_DAYS.map((d) => ({ ...d, dotColors: [] })),
    selectedDate: "2026-05-27",
    onSelect: () => {},
  },
};
