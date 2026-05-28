import type { Meta, StoryObj } from "@storybook/react-vite";
import { KindBadge, KindBadgeList, ImportancePill, ProjectSubBadge } from "./kind-badge";

// ── KindBadge ─────────────────────────────────────────────

const meta = {
  title: "UI/KindBadge",
  component: KindBadge,
  parameters: { layout: "centered" },
} satisfies Meta<typeof KindBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

/** デフォルト（mdサイズ）の KindBadge。 */
export const Default: Story = {
  args: { kindId: "lunch", size: "md" },
};

/** smサイズの KindBadge。 */
export const Small: Story = {
  args: { kindId: "transit", size: "sm" },
};

/** 未知の kindId は何も表示しない。 */
export const Unknown: Story = {
  args: { kindId: "unknown_kind" },
};

/** 各 kind のバッジを並べた一覧表示。 */
export const AllKinds: StoryObj = {
  name: "全 kind 一覧",
  render: () => (
    <div className="flex flex-wrap gap-2 p-4 max-w-sm">
      {(["meal", "morning", "lunch", "dinner", "eatout", "cook",
         "transit", "pay", "sight", "shopping", "walk",
         "routine", "task", "bath", "rest", "sleep", "lodging"] as const).map(
        (kindId) => <KindBadge key={kindId} kindId={kindId} />
      )}
    </div>
  ),
};

// ── KindBadgeList ─────────────────────────────────────────

/** KindBadgeList — 複数バッジを横並びに表示。 */
export const BadgeList: StoryObj = {
  name: "KindBadgeList",
  render: () => (
    <div className="flex flex-col gap-3 p-4">
      <KindBadgeList kindIds={["lunch", "transit", "shopping"]} size="md" />
      <KindBadgeList kindIds={["lunch", "transit", "shopping"]} size="sm" />
    </div>
  ),
};

/** KindBadgeList — max による省略表示。 */
export const BadgeListWithMax: StoryObj = {
  name: "KindBadgeList / max省略",
  render: () => (
    <KindBadgeList
      kindIds={["lunch", "transit", "shopping", "bath", "rest"]}
      max={3}
      size="md"
    />
  ),
};

/** KindBadgeList — 空配列は何も表示しない。 */
export const BadgeListEmpty: StoryObj = {
  name: "KindBadgeList / 空",
  render: () => (
    <div>
      <KindBadgeList kindIds={[]} />
      <span className="text-body-sm text-text-secondary ml-2">（何も表示されない）</span>
    </div>
  ),
};

// ── ImportancePill ────────────────────────────────────────

/** HIGH レベルの ImportancePill。 */
export const ImportancePillHigh: StoryObj = {
  name: "ImportancePill / HIGH",
  render: () => <ImportancePill level="high" />,
};

/** high 以外は何も表示しない。 */
export const ImportancePillOther: StoryObj = {
  name: "ImportancePill / medium（非表示）",
  render: () => (
    <div>
      <ImportancePill level="medium" />
      <span className="text-body-sm text-text-secondary ml-2">（何も表示されない）</span>
    </div>
  ),
};

// ── ProjectSubBadge ───────────────────────────────────────

/** ProjectSubBadge — プロジェクトカラーバッジ。 */
export const ProjectSubBadgeStory: StoryObj = {
  name: "ProjectSubBadge",
  render: () => (
    <div className="flex flex-wrap gap-2 p-4">
      {(["life", "kam", "home", "univ", "sd"] as const).map((color) => (
        <ProjectSubBadge
          key={color}
          project={{ color, title: color.toUpperCase() }}
          size="md"
        />
      ))}
    </div>
  ),
};
