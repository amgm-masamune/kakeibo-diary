import type { Meta, StoryObj } from "@storybook/react-vite";
import { useHydrateAtoms } from "jotai/utils";
import { drawerIntentAtom } from "@/state/ui";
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

const activityTypesById = new Map([["type-1", sampleType]]);
const projectsById = new Map([["proj-1", sampleProject]]);
const paymentLabelsById = new Map([["label-1", { id: "label-1", name: "食費" }]]);

// ── Jotai atom ハイドレーションデコレータ ──────────────────────

function WithDrawerEditOpen({ children }: { children: React.ReactNode }): React.ReactElement {
  useHydrateAtoms([[drawerIntentAtom, { mode: "edit" as const, activityId: ongoingActivity.id }]]);
  return <>{children}</>;
}

function WithDrawerCreateOpen({ children }: { children: React.ReactNode }): React.ReactElement {
  useHydrateAtoms([[drawerIntentAtom, { mode: "create" as const }]]);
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
    allActivities: [ongoingActivity],
    dailyStartedAt: "2024-06-01T06:00:00.000Z",
  },
} satisfies Meta<typeof ActivityDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

// ── Stories ─────────────────────────────────────────────────

/** 編集モード（既存アクティビティ）。 */
export const EditMode: Story = {
  decorators: [
    (Story) => (
      <WithDrawerEditOpen>
        <Story />
      </WithDrawerEditOpen>
    ),
  ],
};

/** 新規作成モード。 */
export const CreateMode: Story = {
  decorators: [
    (Story) => (
      <WithDrawerCreateOpen>
        <Story />
      </WithDrawerCreateOpen>
    ),
  ],
};

/** ドロワーが閉じている状態（atom=null）。 */
export const Closed: Story = {
  args: {},
};
