import type { Meta, StoryObj } from "@storybook/react-vite";
import { ProjectEditor } from "./project-editor";
import type { Project, ProjectId } from "@/lib/domain/types";

// ── フィクスチャー ──────────────────────────────────────────

/** 編集時のサンプルプロジェクト。 */
const sampleProject: Project = {
  id: "proj-1" as ProjectId,
  title: "鎌倉観光",
  body: "2024年夏の鎌倉旅行の記録。主に江ノ島・鎌倉大仏・小町通りを巡る。",
  parentId: null,
  categoryId: null,
  color: "#2E8FCB",
  icon: null,
  isArchived: false,
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2024-01-01T00:00:00.000Z",
};

// ── Meta ────────────────────────────────────────────────────

const meta = {
  title: "Forms/ProjectEditor",
  component: ProjectEditor,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ProjectEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

// ── Stories ─────────────────────────────────────────────────

/**
 * 新規作成モード（existing props なし）。
 * useLiveQuery は Storybook 環境では空配列を返すため、
 * カテゴリセレクターは非表示になる。
 */
export const New: Story = {};

/** 編集モード（既存プロジェクトデータをロード）。 */
export const Edit: Story = {
  args: {
    existing: sampleProject,
  },
};

/** アーカイブ済みプロジェクトの編集。 */
export const EditArchived: Story = {
  args: {
    existing: {
      ...sampleProject,
      id: "proj-2" as ProjectId,
      title: "過去の旅行",
      body: null,
      isArchived: true,
    },
  },
};
