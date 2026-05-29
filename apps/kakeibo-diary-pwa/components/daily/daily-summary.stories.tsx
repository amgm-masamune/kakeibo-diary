import type { Meta, StoryObj } from "@storybook/react-vite";
import { DailySummary } from "./daily-summary";
import type { ResolvedDaily } from "@/lib/domain/types";

/** テスト用 ResolvedDaily フィクスチャ */
const SAMPLE_DAILY: ResolvedDaily = {
  id: "daily-001" as import("@/lib/domain/types").DailyId,
  body: "旅行の計画\n京都へ行く予定。桜がきれいだった。",
  tagIds: [],
  startBoundary: {
    kind: "wake",
    refId: "act-001" as import("@/lib/domain/types").ActivityId,
  },
  endBoundary: {
    kind: "wake",
    refId: "act-002" as import("@/lib/domain/types").ActivityId,
  },
  createdAt: "2026-05-27T07:00:00.000Z",
  updatedAt: "2026-05-27T23:00:00.000Z",
  startedAt: "2026-05-27T07:00:00.000Z",
  endedAt: "2026-05-27T23:30:00.000Z",
  startKind: "wake",
  endKind: "wake",
  date: "2026-05-27",
};

const meta = {
  title: "Daily/DailySummary",
  component: DailySummary,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div className="sb-phone bg-surface">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DailySummary>;

export default meta;
type Story = StoryObj<typeof meta>;

const noop = () => {};

/** デフォルト（タイトルバッジ・本文・就寝あり） */
export const Default: Story = {
  args: {
    daily: SAMPLE_DAILY,
    totalSpent: 15800,
    activityCount: 8,
    onOpenDailyDrawer: noop,
  },
};

/** 就寝未記録 */
export const NoEndTime: Story = {
  args: {
    daily: { ...SAMPLE_DAILY, endedAt: null, endBoundary: null, endKind: null },
    totalSpent: 3200,
    activityCount: 3,
    onOpenDailyDrawer: noop,
  },
};

/** 本文なし（タイトルバッジ・本文ともなし） */
export const NoDiaryBody: Story = {
  args: {
    daily: { ...SAMPLE_DAILY, body: null },
    totalSpent: 0,
    activityCount: 0,
    onOpenDailyDrawer: noop,
  },
};

/** 支出大（桁区切り確認） */
export const LargeSpent: Story = {
  args: {
    daily: SAMPLE_DAILY,
    totalSpent: 1234567,
    activityCount: 25,
    onOpenDailyDrawer: noop,
  },
};

/** 日曜日（曜日カラー確認） */
export const Sunday: Story = {
  args: {
    daily: { ...SAMPLE_DAILY, date: "2026-05-24", startedAt: "2026-05-24T08:00:00.000Z" },
    totalSpent: 5000,
    activityCount: 5,
    onOpenDailyDrawer: noop,
  },
};
