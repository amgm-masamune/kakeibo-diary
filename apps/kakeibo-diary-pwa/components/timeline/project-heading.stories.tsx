import type { Meta, StoryObj } from "@storybook/react-vite";
import { ProjectHeading } from "./project-heading";
import type { Project } from "@/lib/domain/types";
import type { ProjectId } from "@/lib/domain/types";

// ── モックデータ ─────────────────────────────────────────────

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
  title: "Timeline/ProjectHeading",
  component: ProjectHeading,
  parameters: { layout: "centered" },
} satisfies Meta<typeof ProjectHeading>;

export default meta;
type Story = StoryObj<typeof meta>;

/** プロジェクトありのヘッダー。 */
export const WithProject: Story = {
  args: {
    project: mockProject,
    startedAt: "2024-01-15T09:00:00",
    endedAt: "2024-01-15T11:00:00",
    payTotal: 0,
    onAddSub: () => undefined,
  },
};

/** 支払い合計ありのヘッダー。 */
export const WithPayTotal: Story = {
  args: {
    project: mockProject,
    startedAt: "2024-01-15T13:00:00",
    endedAt: "2024-01-15T14:30:00",
    payTotal: 2500,
    onAddSub: () => undefined,
  },
};

/** 未分類（project が null）の区切り線。 */
export const Unclassified: Story = {
  args: {
    project: null,
    startedAt: "2024-01-15T16:00:00",
    endedAt: "2024-01-15T17:00:00",
    payTotal: 0,
  },
};

/** 複数プロジェクトカラーのバリエーション。 */
export const AllColors: StoryObj = {
  name: "全カラー一覧",
  render: () => (
    <div className="flex flex-col gap-2 w-80">
      {(["life", "kam", "home", "univ", "sd"] as const).map((color) => (
        <ProjectHeading
          key={color}
          project={{
            id: `proj_${color}` as ProjectId,
            title: color.toUpperCase(),
            body: null,
            parentId: null,
            categoryId: null,
            color,
            icon: "home",
            isArchived: false,
            createdAt: "2024-01-15T00:00:00",
            updatedAt: "2024-01-15T00:00:00",
          }}
          startedAt="2024-01-15T10:00:00"
          endedAt="2024-01-15T11:00:00"
          payTotal={0}
          onAddSub={() => undefined}
        />
      ))}
    </div>
  ),
};
