import Dexie, { type Table } from "dexie";
import type {
  Activity,
  ActivityPreset,
  ActivityType,
  Daily,
  Separator,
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
  separators!: Table<Separator, string>;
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
    this.version(3).stores({
      activities: "id, parentId, startedAt, endedAt, typeId, *projectIds, *tagIds, orderIndex",
      activityTypes: "id, parentId, name, isSleep, isPayment",
      projects: "id, parentId, categoryId, isArchived, title",
      projectCategories: "id, parentId, name",
      paymentLabels: "id, parentId, name",
      // Daily は境界(Separator)参照インデックスを追加
      dailies: "id, startSeparatorId, endSeparatorId, displayStartDate, displayEndDate, createdAt",
      // 旧 dailySeparators を separators に改称・一般化
      separators: "id, at, source",
      dailySeparators: null,
      tags: "id, &name",
      paymentMethods: "id, parentId, name",
      activityPresets: "id, orderIndex, usageCount, lastUsedAt",
    }).upgrade(async (tx) => {
      // 旧 BoundaryRef を Separator に変換し、Daily に startSeparatorId/endSeparatorId を張る。
      // kind=separator → 既存 DailySeparator を separators へ移送し、その id を使う
      // kind=wake      → 参照 Sleep の時刻で Separator を新規作成
      // 隣接デイリーで同一時刻になる境界は 1 つの Separator に集約し共有させる（連続）。
      const actById = new Map<string, { startedAt: string; endedAt: string | null }>();
      await tx.table("activities").toCollection().each((a) => actById.set(a.id, a));
      const oldSeps = await tx.table("dailySeparators").toArray().catch(() => []);
      for (const s of oldSeps) {
        await tx.table("separators").put({ id: s.id, at: s.at, source: undefined });
      }
      // at -> separatorId（共有のため）
      const byAt = new Map<string, string>();
      oldSeps.forEach((s: { id: string; at: string }) => byAt.set(s.at, s.id));

      const ensureSep = async (at: string, source: "wake"): Promise<string> => {
        const hit = byAt.get(at);
        if (hit) return hit;
        const id = crypto.randomUUID();
        await tx.table("separators").put({ id, at, source });
        byAt.set(at, id);
        return id;
      };

      const sepIdFor = async (
        b: { kind: string; refId: string } | null,
        edge: "start" | "end",
      ): Promise<string | null> => {
        if (!b) return null;
        if (b.kind === "separator") return b.refId;
        const sleep = actById.get(b.refId);
        // start境界: 起床時刻(endedAt)、end境界: 就寝時刻(startedAt)
        const at = edge === "start" ? sleep?.endedAt : sleep?.startedAt;
        return at ? await ensureSep(at, "wake") : null;
      };

      await tx.table("dailies").toCollection().modify(async (d) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const raw = d as any;
        if (!raw.startSeparatorId) {
          raw.startSeparatorId =
            (await sepIdFor(raw.startBoundary, "start")) ??
            (await ensureSep(raw.createdAt, "wake"));
        }
        if (!raw.endSeparatorId) {
          raw.endSeparatorId = await sepIdFor(raw.endBoundary, "end");
        }
        delete raw.startBoundary;
        delete raw.endBoundary;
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
