"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { savePaymentLabel } from "@/lib/db/masters";
import { newPaymentLabelId } from "@/lib/domain/ids";
import { MasterListEditor } from "@/components/forms/master-list-editor";
import type { PaymentLabel, PaymentLabelId } from "@/lib/domain/types";

export default function PaymentLabelsPage() {
  const items = useLiveQuery(() => db().paymentLabels.orderBy("name").toArray(), []) ?? [];

  return (
    <MasterListEditor<PaymentLabel>
      title="支払いラベル (PaymentLabel)"
      items={items}
      makeNew={(name, parentId): PaymentLabel => ({
        id: newPaymentLabelId(),
        name,
        parentId: parentId as PaymentLabelId | null,
        color: "#A8C9E5",
        isUserDefined: true,
      })}
      onSave={async (it) => {
        await savePaymentLabel(it);
      }}
      onDelete={async (it) => {
        await db().paymentLabels.delete(it.id);
      }}
    />
  );
}
