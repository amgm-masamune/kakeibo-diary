import type { Meta, StoryObj } from "@storybook/react-vite";
import { TimelineView } from "./TimelineView";
import type { Activity, ActivityType, Project, Tag } from "@/lib/domain/types";
import type {
  ActivityId,
  ActivityTypeId,
  ProjectId,
  TagId,
} from "@/lib/domain/types";

// ── モックデータ ─────────────────────────────────────────────

const typeBreakfast: ActivityType = {
  id: "type_01" as ActivityTypeId,
  name: "朝食",
  parentId: null,
  color: "#f59e0b",
  icon: null,
  isSleep: false,
  isPayment: false,
  isUserDefined: false,
};

const typeLunch: ActivityType = {
  id: "type_02" as ActivityTypeId,
  name: "昼食",
  parentId: null,
  color: "#10b981",
  icon: null,
  isSleep: false,
  isPayment: false,
  isUserDefined: false,
};

const typeStudy: ActivityType = {
  id: "type_03" as ActivityTypeId,
  name: "勉強",
  parentId: null,
  color: "#6366f1",
  icon: null,
  isSleep: false,
  isPayment: false,
  isUserDefined: false,
};

const typeSleep: ActivityType = {
  id: "type_sleep" as ActivityTypeId,
  name: "睡眠",
  parentId: null,
  color: "#8b5cf6",
  icon: null,
  isSleep: true,
  isPayment: false,
  isUserDefined: false,
};

const projectLife: Project = {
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

const projectStudy: Project = {
  id: "proj_02" as ProjectId,
  title: "勉強",
  body: null,
  parentId: null,
  categoryId: null,
  color: "univ",
  icon: "edit",
  isArchived: false,
  createdAt: "2024-01-15T00:00:00",
  updatedAt: "2024-01-15T00:00:00",
};

const mockActivities: Activity[] = [
  {
    id: "act_01" as ActivityId,
    title: "朝食",
    body: null,
    startedAt: "2024-01-15T07:00:00",
    endedAt: "2024-01-15T07:30:00",
    typeId: "type_01" as ActivityTypeId,
    importance: "medium",
    parentId: null,
    projectIds: ["proj_01" as ProjectId],
    tagIds: [],
    payments: [],
    orderIndex: 0,
    createdAt: "2024-01-15T07:00:00",
    updatedAt: "2024-01-15T07:00:00",
  },
  {
    id: "act_02" as ActivityId,
    title: "アルゴリズム勉強",
    body: "DPの練習問題を解く",
    startedAt: "2024-01-15T09:00:00",
    endedAt: "2024-01-15T11:00:00",
    typeId: "type_03" as ActivityTypeId,
    importance: "high",
    parentId: null,
    projectIds: ["proj_02" as ProjectId],
    tagIds: [],
    payments: [],
    orderIndex: 0,
    createdAt: "2024-01-15T09:00:00",
    updatedAt: "2024-01-15T09:00:00",
  },
  {
    id: "act_03" as ActivityId,
    title: "ランチ",
    body: null,
    startedAt: "2024-01-15T12:00:00",
    endedAt: "2024-01-15T12:45:00",
    typeId: "type_02" as ActivityTypeId,
    importance: "low",
    parentId: null,
    projectIds: ["proj_01" as ProjectId],
    tagIds: [],
    payments: [
      {
        amount: 950,
        labelId: null,
        paidAt: "2024-01-15",
        appliedFrom: "2024-01-15",
        appliedUntil: "2024-01-15",
      },
    ],
    orderIndex: 0,
    createdAt: "2024-01-15T12:00:00",
    updatedAt: "2024-01-15T12:00:00",
  },
];

/** 子アクティビティ付きのアクティビティ一覧。 */
const activitiesWithChildren: Activity[] = [
  ...mockActivities,
  {
    id: "act_child_01" as ActivityId,
    title: "DP問題①",
    body: null,
    startedAt: "2024-01-15T09:00:00",
    endedAt: "2024-01-15T09:45:00",
    typeId: "type_03" as ActivityTypeId,
    importance: "medium",
    parentId: "act_02" as ActivityId,
    projectIds: ["proj_02" as ProjectId],
    tagIds: [],
    payments: [],
    orderIndex: 0,
    createdAt: "2024-01-15T09:00:00",
    updatedAt: "2024-01-15T09:00:00",
  },
  {
    id: "act_child_02" as ActivityId,
    title: "DP問題②",
    body: null,
    startedAt: "2024-01-15T10:00:00",
    endedAt: "2024-01-15T11:00:00",
    typeId: "type_03" as ActivityTypeId,
    importance: "medium",
    parentId: "act_02" as ActivityId,
    projectIds: ["proj_02" as ProjectId],
    tagIds: [],
    payments: [],
    orderIndex: 1,
    createdAt: "2024-01-15T10:00:00",
    updatedAt: "2024-01-15T10:00:00",
  },
];

const emptyTagsById = new Map<string, Tag>();

// ── Stories ─────────────────────────────────────────────────

const meta = {
  title: "Timeline/TimelineView",
  component: TimelineView,
  parameters: { layout: "centered" },
} satisfies Meta<typeof TimelineView>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 通常のタイムライン（複数プロジェクト・重要度バリエーション）。 */
export const Default: Story = {
  args: {
    activities: mockActivities,
    activityTypesById: new Map([
      ["type_01", typeBreakfast],
      ["type_02", typeLunch],
      ["type_03", typeStudy],
    ]),
    projectsById: new Map([
      ["proj_01", projectLife],
      ["proj_02", projectStudy],
    ]),
    paymentLabelsById: new Map(),
    tagsById: emptyTagsById,
    showProjectHeader: true,
    onSelectActivity: () => undefined,
    showHourRules: false,
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
};

/** アクティビティなしの状態（「アクティビティがありません」メッセージを表示）。 */
export const Empty: Story = {
  args: {
    activities: [],
    activityTypesById: new Map(),
    projectsById: new Map(),
    paymentLabelsById: new Map(),
    tagsById: emptyTagsById,
    onSelectActivity: () => undefined,
    showHourRules: false,
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
};

/** プロジェクトヘッダー非表示（showProjectHeader: false）。 */
export const WithoutProjectHeader: Story = {
  args: {
    activities: mockActivities,
    activityTypesById: new Map([
      ["type_01", typeBreakfast],
      ["type_02", typeLunch],
      ["type_03", typeStudy],
    ]),
    projectsById: new Map([
      ["proj_01", projectLife],
      ["proj_02", projectStudy],
    ]),
    paymentLabelsById: new Map(),
    tagsById: emptyTagsById,
    showProjectHeader: false,
    onSelectActivity: () => undefined,
    showHourRules: false,
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
};

/** 子アクティビティ付きのタイムライン。 */
export const WithChildren: Story = {
  args: {
    activities: activitiesWithChildren,
    activityTypesById: new Map([
      ["type_01", typeBreakfast],
      ["type_02", typeLunch],
      ["type_03", typeStudy],
    ]),
    projectsById: new Map([
      ["proj_01", projectLife],
      ["proj_02", projectStudy],
    ]),
    paymentLabelsById: new Map(),
    tagsById: emptyTagsById,
    showProjectHeader: true,
    onSelectActivity: () => undefined,
    showHourRules: false,
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
};

/** 就寝イベントを含むタイムライン（sleep 区切りマーカーが表示される）。 */
export const WithSleepEvent: Story = {
  args: {
    activities: [
      ...mockActivities,
      {
        id: "act_sleep" as ActivityId,
        title: "就寝",
        body: null,
        startedAt: "2024-01-15T23:30:00",
        endedAt: null,
        typeId: "type_sleep" as ActivityTypeId,
        importance: "medium",
        parentId: null,
        projectIds: [],
        tagIds: [],
        payments: [],
        orderIndex: 99,
        createdAt: "2024-01-15T23:30:00",
        updatedAt: "2024-01-15T23:30:00",
      },
    ],
    activityTypesById: new Map([
      ["type_01", typeBreakfast],
      ["type_02", typeLunch],
      ["type_03", typeStudy],
      ["type_sleep", typeSleep],
    ]),
    projectsById: new Map([
      ["proj_01", projectLife],
      ["proj_02", projectStudy],
    ]),
    paymentLabelsById: new Map(),
    tagsById: emptyTagsById,
    showProjectHeader: true,
    onSelectActivity: () => undefined,
    showHourRules: false,
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
};

/** 未分類（projectIds が空）のアクティビティのみ。 */
export const UnclassifiedOnly: Story = {
  args: {
    activities: [
      {
        id: "act_a" as ActivityId,
        title: "メモ",
        body: null,
        startedAt: "2024-01-15T10:00:00",
        endedAt: "2024-01-15T10:30:00",
        typeId: null,
        importance: "medium",
        parentId: null,
        projectIds: [],
        tagIds: [],
        payments: [],
        orderIndex: 0,
        createdAt: "2024-01-15T10:00:00",
        updatedAt: "2024-01-15T10:00:00",
      },
    ],
    activityTypesById: new Map(),
    projectsById: new Map(),
    paymentLabelsById: new Map(),
    tagsById: emptyTagsById,
    showProjectHeader: true,
    onSelectActivity: () => undefined,
    showHourRules: false,
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
};
