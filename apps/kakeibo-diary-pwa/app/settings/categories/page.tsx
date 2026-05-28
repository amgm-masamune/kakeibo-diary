"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { saveProjectCategory } from "@/lib/db/masters";
import { newProjectCategoryId } from "@/lib/domain/ids";
import { MasterListEditor } from "@/components/forms/master-list-editor";
import type { ProjectCategory, ProjectCategoryId } from "@/lib/domain/types";

export default function CategoriesPage() {
  const items = useLiveQuery(() => db().projectCategories.orderBy("name").toArray(), []) ?? [];

  return (
    <MasterListEditor<ProjectCategory>
      title="カテゴリ (ProjectCategory)"
      items={items}
      makeNew={(name, parentId): ProjectCategory => ({
        id: newProjectCategoryId(),
        name,
        parentId: parentId as ProjectCategoryId | null,
        color: "#A8C9E5",
        isUserDefined: true,
      })}
      onSave={async (it) => {
        await saveProjectCategory(it);
      }}
      onDelete={async (it) => {
        await db().projectCategories.delete(it.id);
      }}
    />
  );
}
