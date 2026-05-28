import { useState } from "react";
import type React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MasterListEditor } from "./master-list-editor";
import type { ActivityType, ActivityTypeId, PaymentLabel, PaymentLabelId } from "@/lib/domain/types";

// ── フィクスチャー ──────────────────────────────────────────

/** ActivityType 用のサンプルデータ。 */
const sampleActivityTypes: ActivityType[] = [
  {
    id: "type-1" as ActivityTypeId,
    name: "観光",
    parentId: null,
    color: "#4FA974",
    icon: null,
    isSleep: false,
    isPayment: false,
    isUserDefined: true,
  },
  {
    id: "type-2" as ActivityTypeId,
    name: "食事",
    parentId: null,
    color: "#E07AA8",
    icon: null,
    isSleep: false,
    isPayment: false,
    isUserDefined: true,
  },
  {
    id: "type-3" as ActivityTypeId,
    name: "移動",
    parentId: null,
    color: "#2E8FCB",
    icon: null,
    isSleep: false,
    isPayment: false,
    isUserDefined: true,
  },
];

/** PaymentLabel 用のサンプルデータ。 */
const samplePaymentLabels: PaymentLabel[] = [
  {
    id: "label-1" as PaymentLabelId,
    name: "食費",
    parentId: null,
    color: null,
    isUserDefined: true,
  },
  {
    id: "label-2" as PaymentLabelId,
    name: "交通費",
    parentId: null,
    color: null,
    isUserDefined: true,
  },
];

// ── デモラッパー ──────────────────────────────────────────────

/** インタラクティブな CRUD デモ（ActivityType 用）。 */
function ActivityTypeEditorDemo({
  initialItems,
}: {
  initialItems: ActivityType[];
}): React.ReactElement {
  const [items, setItems] = useState<ActivityType[]>(initialItems);

  function makeNew(name: string, parentId: string | null): ActivityType {
    return {
      id: `type-${Date.now()}` as ActivityTypeId,
      name,
      parentId: parentId as ActivityTypeId | null,
      color: "#4FA974",
      icon: null,
      isSleep: false,
      isPayment: false,
      isUserDefined: true,
    };
  }

  async function onSave(item: ActivityType): Promise<void> {
    setItems((prev) => {
      const exists = prev.some((i) => i.id === item.id);
      return exists ? prev.map((i) => (i.id === item.id ? item : i)) : [...prev, item];
    });
  }

  async function onDelete(item: ActivityType): Promise<void> {
    setItems((prev) => prev.filter((i) => i.id !== item.id));
  }

  return (
    <MasterListEditor
      title="アクティビティ種類"
      items={items}
      makeNew={makeNew}
      onSave={onSave}
      onDelete={onDelete}
    />
  );
}

/** インタラクティブな CRUD デモ（PaymentLabel 用）。 */
function PaymentLabelEditorDemo({
  initialItems,
}: {
  initialItems: PaymentLabel[];
}): React.ReactElement {
  const [items, setItems] = useState<PaymentLabel[]>(initialItems);

  function makeNew(name: string, parentId: string | null): PaymentLabel {
    return {
      id: `label-${Date.now()}` as PaymentLabelId,
      name,
      parentId: parentId as PaymentLabelId | null,
      color: null,
      isUserDefined: true,
    };
  }

  async function onSave(item: PaymentLabel): Promise<void> {
    setItems((prev) => {
      const exists = prev.some((i) => i.id === item.id);
      return exists ? prev.map((i) => (i.id === item.id ? item : i)) : [...prev, item];
    });
  }

  async function onDelete(item: PaymentLabel): Promise<void> {
    setItems((prev) => prev.filter((i) => i.id !== item.id));
  }

  return (
    <MasterListEditor
      title="支払いラベル"
      items={items}
      makeNew={makeNew}
      onSave={onSave}
      onDelete={onDelete}
    />
  );
}

// ── Meta ────────────────────────────────────────────────────

const meta = {
  title: "Forms/MasterListEditor",
  component: MasterListEditor,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof MasterListEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

// ── Stories ─────────────────────────────────────────────────

/** アクティビティ種類エディタ（複数データあり）。 */
export const ActivityTypes: StoryObj = {
  render: () => <ActivityTypeEditorDemo initialItems={sampleActivityTypes} />,
};

/** 支払いラベルエディタ（複数データあり）。 */
export const PaymentLabels: StoryObj = {
  render: () => <PaymentLabelEditorDemo initialItems={samplePaymentLabels} />,
};

/** 空の状態（データなし）。 */
export const Empty: StoryObj = {
  render: () => <ActivityTypeEditorDemo initialItems={[]} />,
};
