import Dexie, { type Table } from "dexie";
import type {
  Activity,
  ActivityPreset,
  ActivityType,
  Daily,
  DailySeparator,
  PaymentLabel,
  PaymentMethod,
  Project,
  ProjectCategory,
  Tag,
} from "@/lib/domain/types";

export class KakeiboDB extends Dexie {
  activities!: Table<Activity, string>;
  activityTypes!: Table<ActivityType, string>;
  projects!: Table<Project, string>;
  projectCategories!: Table<ProjectCategory, string>;
  paymentLabels!: Table<PaymentLabel, string>;
  dailies!: Table<Daily, string>;
  dailySeparators!: Table<DailySeparator, string>;
  tags!: Table<Tag, string>;
  paymentMethods!: Table<PaymentMethod, string>;
  activityPresets!: Table<ActivityPreset, string>;

  constructor() {
    super("kakeibo-diary");
    this.version(1).stores({
      activities: "id, parentId, startedAt, endedAt, typeId, *projectIds, *tagIds, orderIndex",
      activityTypes: "id, parentId, name, isSleep, isPayment",
      projects: "id, parentId, categoryId, isArchived, title",
      projectCategories: "id, parentId, name",
      paymentLabels: "id, parentId, name",
      dailies: "id, createdAt",
      dailySeparators: "id, at",
      tags: "id, &name",
    });
    this.version(2).stores({
      activities: "id, parentId, startedAt, endedAt, typeId, *projectIds, *tagIds, orderIndex",
      activityTypes: "id, parentId, name, isSleep, isPayment",
      projects: "id, parentId, categoryId, isArchived, title",
      projectCategories: "id, parentId, name",
      paymentLabels: "id, parentId, name",
      dailies: "id, createdAt, displayStartDate, displayEndDate",
      dailySeparators: "id, at",
      tags: "id, &name",
      paymentMethods: "id, parentId, name",
      activityPresets: "id, orderIndex, usageCount, lastUsedAt",
    }).upgrade(async (tx) => {
      await tx.table("dailies").toCollection().modify((d) => {
        const ymd = ((d as { date?: string; createdAt?: string }).date ?? d.createdAt)?.slice(0, 10);
        if (!d.displayStartDate) d.displayStartDate = ymd;
        if (!d.displayEndDate) d.displayEndDate = ymd;
      });
    });
  }
}

let _db: KakeiboDB | null = null;

export function db(): KakeiboDB {
  if (!_db) _db = new KakeiboDB();
  return _db;
}

/** テスト専用: 新しいDBに差し替える。 */
export function __setDbForTests(next: KakeiboDB | null): void {
  _db = next;
}
