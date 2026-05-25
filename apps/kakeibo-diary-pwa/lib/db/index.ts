import Dexie, { type Table } from "dexie";
import type {
  Activity,
  ActivityType,
  Daily,
  DailySeparator,
  PaymentLabel,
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
  }
}

let _db: KakeiboDB | null = null;

export function db(): KakeiboDB {
  if (!_db) _db = new KakeiboDB();
  return _db;
}

/** For tests only: replace with a fresh DB. */
export function __setDbForTests(next: KakeiboDB | null): void {
  _db = next;
}
