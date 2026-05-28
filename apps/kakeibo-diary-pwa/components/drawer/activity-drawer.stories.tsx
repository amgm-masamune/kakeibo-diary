import type { Meta, StoryObj } from "@storybook/react-vite";
import { useHydrateAtoms } from "jotai/utils";
import { drawerActivityAtom } from "@/state/ui";
import { ActivityDrawer } from "./activity-drawer";
import type { Activity, ActivityId, ActivityType, ActivityTypeId, Project, ProjectId, PaymentLabelId } from "@/lib/domain/types";

// ── フィクスチャー ──────────────────────────────────────────

const sampleProject: Project = {
  id: "proj-1" as ProjectId,
  title: "鎌倉観光",
  body: null,
  parentId: null,
  categoryId: null,
  color: "kam",
  icon: null,
  isArchived: false,
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2024-01-01T00:00:00.000Z",
};

const sampleType: ActivityType = {
  id: "type-1" as ActivityTypeId,
  name: "観光",
  parentId: null,
  color: "#4FA974",
  icon: null,
  isSleep: false,
  isPayment: false,
  isUserDefined: false,
};

const ongoingActivity: Activity = {
  id: "act-1" as ActivityId,
  title: "鎌倉駅前商店街を観光",
  body: "小町通りを歩いて、お土産を購入した。",
  startedAt: "2024-06-01T10:00:00.000Z",
  endedAt: null,
  typeId: "type-1" as ActivityTypeId,
  importance: "high",
  parentId: null,
  projectIds: ["proj-1" as ProjectId],
  tagIds: [],
  payments: [],
  orderIndex: 0,
  createdAt: "2024-06-01T10:00:00.000Z",
  updatedAt: "2024-06-01T10:00:00.000Z",
};

const completedActivity: Activity = {
  ...ongoingActivity,
  id: "act-2" as ActivityId,
  endedAt: "2024-06-01T12:00:00.000Z",
  importance: "medium",
};

const activityWithPayments: Activity = {
  ...ongoingActivity,
  id: "act-3" as ActivityId,
  title: "昼食（鎌倉料理）",
  body: null,
  endedAt: "2024-06-01T13:00:00.000Z",
  payments: [
    {
      amount: 1800,
      labelId: "label-1" as PaymentLabelId,
      paidAt: "2024-06-01",
      appliedFrom: "2024-06-01",
      appliedUntil: "2024-06-01",
    },
    {
      amount: 500,
      labelId: null,
      paidAt: "2024-06-01",
      appliedFrom: "2024-06-01",
      appliedUntil: "2024-06-01",
    },
  ],
};

const activityTypesById = new Map([["type-1", sampleType]]);
const projectsById = new Map([["proj-1", sampleProject]]);
const paymentLabelsById = new Map([["label-1", { id: "label-1", name: "食費" }]]);

// ── Jotai atom ハイドレーションデコレータ ──────────────────────

function WithDrawerOpen({
  children,
  activity,
}: {
  children: React.ReactNode;
  activity: Activity;
}): React.ReactElement {
  useHydrateAtoms([[drawerActivityAtom, activity]]);
  return <>{children}</>;
}

// ── Meta ────────────────────────────────────────────────────

const meta = {
  title: "Drawer/ActivityDrawer",
  component: ActivityDrawer,
  parameters: { layout: "fullscreen" },
  args: {
    activityTypesById,
    projectsById,
    paymentLabelsById,
  },
} satisfies Meta<typeof ActivityDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

// ── Stories ─────────────────────────────────────────────────

/** 進行中アクティビティ（「完了する」ボタンあり）。 */
export const Ongoing: Story = {
  decorators: [
    (Story) => (
      <WithDrawerOpen activity={ongoingActivity}>
        <Story />
      </WithDrawerOpen>
    ),
  ],
};

/** 完了済みアクティビティ。 */
export const Completed: Story = {
  decorators: [
    (Story) => (
      <WithDrawerOpen activity={completedActivity}>
        <Story />
      </WithDrawerOpen>
    ),
  ],
};

/** 支払い情報があるアクティビティ。 */
export const WithPayments: Story = {
  decorators: [
    (Story) => (
      <WithDrawerOpen activity={activityWithPayments}>
        <Story />
      </WithDrawerOpen>
    ),
  ],
};

/** ドロワーが閉じている状態（atom=null）。 */
export const Closed: Story = {};
