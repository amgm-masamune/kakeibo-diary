import { useState } from "react";
import type React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ActivityEditor } from "./activity-editor";
import type {
  Activity,
  ActivityId,
  ActivityTypeId,
  PaymentLabelId,
  ProjectId,
} from "@/lib/domain/types";

// ── フィクスチャー ──────────────────────────────────────────

/** 新規作成時は props なしで使用する。 */

/** 編集時のサンプルアクティビティ（完了済み）。 */
const sampleExisting: Activity = {
  id: "act-1" as ActivityId,
  title: "鎌倉駅前商店街を観光",
  body: "小町通りを歩いてお土産を購入。混雑していたが楽しかった。",
  startedAt: "2024-06-01T10:00:00.000Z",
  endedAt: "2024-06-01T12:00:00.000Z",
  typeId: "type-1" as ActivityTypeId,
  importance: "high",
  parentId: null,
  projectIds: ["proj-1" as ProjectId],
  tagIds: [],
  payments: [
    {
      amount: 1800,
      labelId: "label-1" as PaymentLabelId,
      paidAt: "2024-06-01",
      appliedFrom: "2024-06-01",
      appliedUntil: "2024-06-01",
    },
  ],
  orderIndex: 0,
  createdAt: "2024-06-01T10:00:00.000Z",
  updatedAt: "2024-06-01T12:00:00.000Z",
};

/** 進行中（endedAt=null）のサンプルアクティビティ。 */
const ongoingActivity: Activity = {
  ...sampleExisting,
  id: "act-2" as ActivityId,
  title: "鎌倉散策",
  body: null,
  endedAt: null,
  payments: [],
};

// ── ActivityEditorラッパー ──────────────────────────────────
// useActivityEditor が Dexie (useLiveQuery) を使うため、
// Storybook では内部の DB クエリ結果が空配列になる。
// フォームの UI 確認には支障がないため、そのまま利用する。

/** 新規作成モードのラッパー。 */
function NewActivityEditorDemo(): React.ReactElement {
  const [key, setKey] = useState(0);
  return (
    <div>
      <button
        type="button"
        onClick={() => setKey((k) => k + 1)}
        className="fixed top-2 right-2 z-50 py-1 px-3 rounded bg-surface-sunken border border-border text-[12px] text-text-secondary cursor-pointer"
      >
        リセット
      </button>
      <ActivityEditor key={key} />
    </div>
  );
}

/** 編集モードのラッパー。 */
function EditActivityEditorDemo({ existing }: { existing: Activity }): React.ReactElement {
  return <ActivityEditor existing={existing} />;
}

// ── Meta ────────────────────────────────────────────────────

const meta = {
  title: "Forms/ActivityEditor",
  component: ActivityEditor,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ActivityEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

// ── Stories ─────────────────────────────────────────────────

/** 新規作成モード（タイトル・時間・重要度などを入力できる）。 */
export const New: Story = {
  render: () => <NewActivityEditorDemo />,
};

/** 編集モード（既存アクティビティをロードした状態）。 */
export const Edit: Story = {
  render: () => <EditActivityEditorDemo existing={sampleExisting} />,
};

/** 進行中アクティビティの編集（endedAt=null）。 */
export const EditOngoing: Story = {
  render: () => <EditActivityEditorDemo existing={ongoingActivity} />,
};

/** プリセット開始時刻を指定して新規作成。 */
export const WithPresetStartTime: Story = {
  render: () => (
    <ActivityEditor presetStartedAt="2024-06-01T14:00:00.000Z" />
  ),
};
