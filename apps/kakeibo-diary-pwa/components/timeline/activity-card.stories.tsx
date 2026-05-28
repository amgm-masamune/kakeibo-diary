import type { Meta, StoryObj } from "@storybook/react-vite";
import { ActivityCard } from "./activity-card";
import type { Activity, ActivityType, Project } from "@/lib/domain/types";
import type {
  ActivityId,
  DailyId,
  ActivityTypeId,
  ProjectId,
} from "@/lib/domain/types";

// ── モックデータ ─────────────────────────────────────────────

const mockActivity: Activity = {
  id: "act_01" as ActivityId,
  title: "朝食",
  body: null,
  startedAt: "2024-01-15T08:00:00",
  endedAt: "2024-01-15T08:30:00",
  typeId: "type_01" as ActivityTypeId,
  importance: "medium",
  parentId: null,
  projectIds: ["proj_01" as ProjectId],
  tagIds: [],
  payments: [],
  orderIndex: 0,
  createdAt: "2024-01-15T08:00:00",
  updatedAt: "2024-01-15T08:00:00",
};

const mockType: ActivityType = {
  id: "type_01" as ActivityTypeId,
  name: "朝食",
  parentId: null,
  color: "#f59e0b",
  icon: null,
  isSleep: false,
  isPayment: false,
  isUserDefined: false,
};

const mockProject: Project = {
  id: "proj_01" as ProjectId,
  title: "生活",
  body: null,
  parentId: null,
  categoryId: null,
  color: "life",
  icon: "home",
  isArchived: false,
  createdAt: "2024-01-15T00:00:00",
  updatedAt: "2024-01-15T00:00:00",
};

// ── Stories ─────────────────────────────────────────────────

const meta = {
  title: "Timeline/ActivityCard",
  component: ActivityCard,
  parameters: { layout: "centered" },
} satisfies Meta<typeof ActivityCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 基本的なアクティビティカード（重要度: medium）。 */
export const Default: Story = {
  args: {
    activity: mockActivity,
    type: mockType,
    primaryProject: mockProject,
    crossProjects: [],
    showImportance: true,
    childPaymentTotal: 0,
    onOpen: () => undefined,
  },
};

/** 重要度 high のカード（背景色が変わる）。 */
export const HighImportance: Story = {
  args: {
    activity: { ...mockActivity, importance: "high" },
    type: mockType,
    primaryProject: mockProject,
    crossProjects: [],
    showImportance: true,
    onOpen: () => undefined,
  },
};

/** 重要度 low のカード（背景色が変わる）。 */
export const LowImportance: Story = {
  args: {
    activity: { ...mockActivity, importance: "low" },
    type: mockType,
    primaryProject: mockProject,
    crossProjects: [],
    showImportance: true,
    onOpen: () => undefined,
  },
};

/** 進行中のアクティビティ（endedAt が null）。 */
export const Ongoing: Story = {
  args: {
    activity: { ...mockActivity, endedAt: null },
    type: mockType,
    crossProjects: [],
    showImportance: true,
    onOpen: () => undefined,
  },
};

/** 支払い情報ありのカード。 */
export const WithPayment: Story = {
  args: {
    activity: {
      ...mockActivity,
      title: "ランチ",
      payments: [
        {
          amount: 1200,
          labelId: null,
          paidAt: "2024-01-15",
          appliedFrom: "2024-01-15",
          appliedUntil: "2024-01-15",
        },
      ],
    },
    type: { ...mockType, name: "外食" },
    crossProjects: [],
    showImportance: true,
    onOpen: () => undefined,
  },
};

/** 子アクティビティの支払い合計あり。 */
export const WithChildPayments: Story = {
  args: {
    activity: {
      ...mockActivity,
      title: "旅行",
      payments: [
        {
          amount: 5000,
          labelId: null,
          paidAt: "2024-01-15",
          appliedFrom: "2024-01-15",
          appliedUntil: "2024-01-15",
        },
      ],
    },
    type: { ...mockType, name: "移動" },
    crossProjects: [],
    showImportance: true,
    childPaymentTotal: 3000,
    onOpen: () => undefined,
  },
};

/** 本文（body）があるカード。 */
export const WithBody: Story = {
  args: {
    activity: {
      ...mockActivity,
      title: "勉強",
      body: "アルゴリズムの復習をした。特にDPが難しかった。次回はグラフ理論を学ぶ予定。",
    },
    type: { ...mockType, name: "勉強" },
    crossProjects: [],
    showImportance: false,
    onOpen: () => undefined,
  },
};

/** クロスプロジェクトバッジありのカード。 */
export const WithCrossProjects: Story = {
  args: {
    activity: {
      ...mockActivity,
      title: "ミーティング",
      projectIds: ["proj_01" as ProjectId, "proj_02" as ProjectId],
    },
    type: { ...mockType, name: "課題" },
    primaryProject: mockProject,
    crossProjects: [
      {
        id: "proj_02" as ProjectId,
        title: "大学",
        body: null,
        parentId: null,
        categoryId: null,
        color: "univ",
        icon: "edit",
        isArchived: false,
        createdAt: "2024-01-15T00:00:00",
        updatedAt: "2024-01-15T00:00:00",
      },
    ],
    showImportance: true,
    onOpen: () => undefined,
  },
};

/** 幅制限ありの表示確認（スマートフォン幅）。 */
export const InPhoneFrame: StoryObj = {
  name: "スマートフォン幅",
  render: () => (
    <div className="w-80">
      <ActivityCard
        activity={mockActivity}
        type={mockType}
        primaryProject={mockProject}
        crossProjects={[]}
        showImportance
        onOpen={() => undefined}
      />
    </div>
  ),
};
