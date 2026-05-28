"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { saveActivityType } from "@/lib/db/masters";
import { newActivityTypeId } from "@/lib/domain/ids";
import { MasterListEditor } from "@/components/forms/master-list-editor";
import type { ActivityType, ActivityTypeId } from "@/lib/domain/types";

export default function ActivityTypesPage() {
  const items = useLiveQuery(() => db().activityTypes.orderBy("name").toArray(), []) ?? [];

  return (
    <MasterListEditor<ActivityType>
      title="種類 (ActivityType)"
      items={items}
      makeNew={(name, parentId): ActivityType => ({
        id: newActivityTypeId(),
        name,
        parentId: parentId as ActivityTypeId | null,
        color: "#A8C9E5",
        icon: null,
        isSleep: false,
        isPayment: false,
        isUserDefined: true,
      })}
      onSave={async (it) => {
        await saveActivityType(it);
      }}
      onDelete={async (it) => {
        await db().activityTypes.delete(it.id);
      }}
      extraFieldsForRow={(item, onChange) => (
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-caption">
            色:
            <input
              type="color"
              value={item.color}
              onChange={(e) => onChange({ color: e.target.value } as Partial<ActivityType>)}
              className="w-10 h-7 rounded border border-border"
            />
          </label>
          {item.isUserDefined && (
            <>
              <label className="flex items-center gap-2 text-caption">
                <input
                  type="checkbox"
                  checked={item.isSleep}
                  onChange={(e) => onChange({ isSleep: e.target.checked } as Partial<ActivityType>)}
                />
                isSleep (デイリー境界)
              </label>
              <label className="flex items-center gap-2 text-caption">
                <input
                  type="checkbox"
                  checked={item.isPayment}
                  onChange={(e) => onChange({ isPayment: e.target.checked } as Partial<ActivityType>)}
                />
                isPayment (支払い欄を強調)
              </label>
            </>
          )}
        </div>
      )}
    />
  );
}
