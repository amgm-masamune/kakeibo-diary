import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Icon,
  KindIcon,
  ProjectIcon,
  IconPlus,
  IconClose,
  IconCheck,
  IconEdit,
  IconCalendar,
} from "./Icon";
import type { IconName } from "./Icon";

// ── Icon（汎用ディスパッチ）────────────────────────────────

const meta = {
  title: "Icons/Icon",
  component: Icon,
  parameters: { layout: "centered" },
  argTypes: {
    name: {
      control: "select",
      options: [
        "plus", "close", "check", "edit", "calendar", "tag", "folder",
        "wake", "sleep", "breakfast", "lunch", "dinner", "eatout", "cook",
        "routine", "transit", "shopping", "sightsee", "study", "bath",
        "walk", "rest", "lodging", "pay",
      ] satisfies IconName[],
    },
    size: { control: { type: "number", min: 12, max: 48 } },
  },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 汎用 Icon コンポーネントのデフォルト表示。 */
export const Default: Story = {
  args: { name: "plus", size: 24 },
};

/** サイズ変更の確認用。 */
export const Large: Story = {
  args: { name: "calendar", size: 40 },
};

// ── KindIcon ──────────────────────────────────────────────

/** KindIcon — kindId 文字列からアイコンを解決して描画。 */
export const KindIconStory: StoryObj = {
  name: "KindIcon",
  render: () => (
    <div className="flex flex-wrap gap-3 p-4">
      {(["breakfast", "lunch", "dinner", "transit", "shopping", "study", "bath", "rest", "sleep"] as const).map(
        (kindId) => (
          <div key={kindId} className="flex flex-col items-center gap-1">
            <KindIcon kindId={kindId} size={24} />
            <span className="text-micro text-text-tertiary">{kindId}</span>
          </div>
        )
      )}
    </div>
  ),
};

/** 未知の kindId は null を返すことを確認。 */
export const KindIconUnknown: StoryObj = {
  name: "KindIcon / 未知のkindId",
  render: () => (
    <div>
      <KindIcon kindId="unknown_kind" size={24} />
      <span className="text-body-sm text-text-secondary ml-2">（何も表示されない）</span>
    </div>
  ),
};

// ── ProjectIcon ───────────────────────────────────────────

/** ProjectIcon — プロジェクト名からアイコンを解決して描画。 */
export const ProjectIconStory: StoryObj = {
  name: "ProjectIcon",
  render: () => (
    <div className="flex flex-wrap gap-3 p-4">
      {(["home", "torii", "sparkle", "cap", "life", "kam", "univ"] as const).map(
        (name) => (
          <div key={name} className="flex flex-col items-center gap-1">
            <ProjectIcon name={name} size={24} />
            <span className="text-micro text-text-tertiary">{name}</span>
          </div>
        )
      )}
    </div>
  ),
};

// ── アクションアイコン一覧 ────────────────────────────────

/** よく使うアクションアイコンを並べて表示。 */
export const ActionIcons: StoryObj = {
  name: "アクションアイコン一覧",
  render: () => (
    <div className="flex flex-wrap gap-4 p-4">
      {([
        { Component: IconPlus,    label: "plus" },
        { Component: IconClose,   label: "close" },
        { Component: IconCheck,   label: "check" },
        { Component: IconEdit,    label: "edit" },
        { Component: IconCalendar, label: "calendar" },
      ] as const).map(({ Component, label }) => (
        <div key={label} className="flex flex-col items-center gap-1">
          <Component size={24} />
          <span className="text-micro text-text-tertiary">{label}</span>
        </div>
      ))}
    </div>
  ),
};
