import { db } from "./index";
import type {
  ActivityType,
  PaymentLabel,
  PaymentMethod,
  Project,
  ProjectCategory,
  Tag,
} from "@/lib/domain/types";

export async function listActivityTypes(): Promise<ActivityType[]> {
  return db().activityTypes.orderBy("name").toArray();
}

export async function listProjectCategories(): Promise<ProjectCategory[]> {
  return db().projectCategories.orderBy("name").toArray();
}

export async function listPaymentLabels(): Promise<PaymentLabel[]> {
  return db().paymentLabels.orderBy("name").toArray();
}

export async function listProjects(includeArchived = false): Promise<Project[]> {
  const all = await db().projects.orderBy("title").toArray();
  return includeArchived ? all : all.filter((p) => !p.isArchived);
}

export async function listTags(): Promise<Tag[]> {
  return db().tags.orderBy("name").toArray();
}

export async function saveActivityType(t: ActivityType): Promise<void> {
  await db().activityTypes.put(t);
}
export async function saveProjectCategory(c: ProjectCategory): Promise<void> {
  await db().projectCategories.put(c);
}
export async function savePaymentLabel(l: PaymentLabel): Promise<void> {
  await db().paymentLabels.put(l);
}
export async function saveProject(p: Project): Promise<void> {
  await db().projects.put(p);
}
export async function saveTag(t: Tag): Promise<void> {
  await db().tags.put(t);
}

/**
 * 支払い方法の一覧を返す。
 */
export async function listPaymentMethods(): Promise<PaymentMethod[]> {
  return db().paymentMethods.orderBy("name").toArray();
}

/**
 * 支払い方法を保存（insert or update）する。
 */
export async function savePaymentMethod(m: PaymentMethod): Promise<void> {
  await db().paymentMethods.put(m);
}

export async function archiveProjectRecursive(rootId: string, archived: boolean): Promise<void> {
  const all = await db().projects.toArray();
  const queue: string[] = [rootId];
  const visited = new Set<string>();
  await db().transaction("rw", db().projects, async () => {
    while (queue.length) {
      const id = queue.shift()!;
      if (visited.has(id)) continue;
      visited.add(id);
      await db().projects.update(id, { isArchived: archived });
      for (const p of all) if (p.parentId === id) queue.push(p.id);
    }
  });
}
