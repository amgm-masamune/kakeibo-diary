import type React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useHydrateAtoms } from "jotai/utils";
import { createSheetOpenAtom, createSheetDefaultProjectIdAtom } from "@/state/ui";
import { CreateSheet } from "./create-sheet";
import type { ActivityType, ActivityTypeId, Project, ProjectId } from "@/lib/domain/types";

// ── フィクスチャー ──────────────────────────────────────────

const sampleProjects: Project[] = [
  {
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
  },
  {
    id: "proj-2" as ProjectId,
    title: "日常生活",
    body: null,
    parentId: null,
    categoryId: null,
    color: "life",
    icon: null,
    isArchived: false,
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  },
];

const sampleActivityTypes: ActivityType[] = [
  {
    id: "type-1" as ActivityTypeId,
    name: "観光",
    parentId: null,
    color: "#4FA974",
    icon: null,
    isSleep: false,
    isPayment: false,
    isUserDefined: false,
  },
  {
    id: "type-2" as ActivityTypeId,
    name: "食事",
    parentId: null,
    color: "#E07AA8",
    icon: null,
    isSleep: false,
    isPayment: false,
    isUserDefined: false,
  },
  {
    id: "type-3" as ActivityTypeId,
    name: "移動",
    parentId: null,
    color: "#2E8FCB",
    icon: null,
    isSleep: false,
    isPayment: false,
    isUserDefined: false,
  },
  {
    id: "type-4" as ActivityTypeId,
    name: "買い物",
    parentId: null,
    color: "#A285D8",
    icon: null,
    isSleep: false,
    isPayment: true,
    isUserDefined: false,
  },
];

const projectsById = new Map(sampleProjects.map((p) => [p.id, p]));

// ── Jotai atom ハイドレーションデコレータ ──────────────────────

/** シートを開いた状態でハイドレートするヘルパー。 */
function WithSheetOpen({
  children,
  defaultProjectId = "",
}: {
  children: React.ReactNode;
  defaultProjectId?: string;
}): React.ReactElement {
  useHydrateAtoms([
    [createSheetOpenAtom, true],
    [createSheetDefaultProjectIdAtom, defaultProjectId],
  ]);
  return <>{children}</>;
}

// ── Meta ────────────────────────────────────────────────────

const meta = {
  title: "Drawer/CreateSheet",
  component: CreateSheet,
  parameters: { layout: "fullscreen" },
  args: {
    projectsById,
    activityTypes: sampleActivityTypes,
  },
} satisfies Meta<typeof CreateSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

// ── Stories ─────────────────────────────────────────────────

/** シートが開いた状態（プロジェクト・種類あり）。 */
export const Open: Story = {
  decorators: [
    (Story) => (
      <WithSheetOpen>
        <Story />
      </WithSheetOpen>
    ),
  ],
};

/** デフォルトプロジェクトが選択済みの状態で開く。 */
export const WithDefaultProject: Story = {
  decorators: [
    (Story) => (
      <WithSheetOpen defaultProjectId="proj-1">
        <Story />
      </WithSheetOpen>
    ),
  ],
};

/** プロジェクトなし・種類なしのシンプル状態。 */
export const Minimal: Story = {
  args: {
    projectsById: new Map(),
    activityTypes: [],
  },
  decorators: [
    (Story) => (
      <WithSheetOpen>
        <Story />
      </WithSheetOpen>
    ),
  ],
};

/** シートが閉じている状態（atom=false）。 */
export const Closed: Story = {};
