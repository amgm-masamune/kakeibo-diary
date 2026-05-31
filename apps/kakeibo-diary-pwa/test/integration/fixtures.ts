import type { KakeiboDB } from "@/lib/db";
import type {
  Activity,
  ActivityId,
  ActivityType,
  ActivityTypeId,
  BoundaryRef,
  Daily,
  DailyId,
  DailySeparator,
  DailySeparatorId,
  PaymentLabel,
  PaymentLabelId,
  Project,
  ProjectCategory,
  ProjectCategoryId,
  ProjectId,
} from "@/lib/domain/types";

export const TEST_DATE = "2026-05-28";
export const TEST_NOW = "2026-05-28T09:00:00.000Z";

/** テスト用のアクティビティタイプを生成する。 */
export function buildActivityType(
  overrides: Partial<ActivityType> & { id: ActivityTypeId },
): ActivityType {
  return {
    id: overrides.id,
    name: overrides.name ?? "種類",
    parentId: overrides.parentId ?? null,
    color: overrides.color ?? "#2E8FCB",
    icon: overrides.icon ?? null,
    isSleep: overrides.isSleep ?? false,
    isPayment: overrides.isPayment ?? false,
    isUserDefined: overrides.isUserDefined ?? true,
  };
}

/** テスト用のプロジェクトカテゴリを生成する。 */
export function buildProjectCategory(
  overrides: Partial<ProjectCategory> & { id: ProjectCategoryId },
): ProjectCategory {
  return {
    id: overrides.id,
    name: overrides.name ?? "カテゴリ",
    parentId: overrides.parentId ?? null,
    color: overrides.color ?? null,
    isUserDefined: overrides.isUserDefined ?? true,
  };
}

/** テスト用のプロジェクトを生成する。 */
export function buildProject(
  overrides: Partial<Project> & { id: ProjectId },
): Project {
  return {
    id: overrides.id,
    title: overrides.title ?? "プロジェクト",
    body: overrides.body ?? null,
    parentId: overrides.parentId ?? null,
    categoryId: overrides.categoryId ?? null,
    color: overrides.color ?? "life",
    icon: overrides.icon ?? null,
    isArchived: overrides.isArchived ?? false,
    createdAt: overrides.createdAt ?? TEST_NOW,
    updatedAt: overrides.updatedAt ?? TEST_NOW,
  };
}

/** テスト用の支払いラベルを生成する。 */
export function buildPaymentLabel(
  overrides: Partial<PaymentLabel> & { id: PaymentLabelId },
): PaymentLabel {
  return {
    id: overrides.id,
    name: overrides.name ?? "未分類",
    parentId: overrides.parentId ?? null,
    color: overrides.color ?? null,
    isUserDefined: overrides.isUserDefined ?? true,
  };
}

/** テスト用のアクティビティを生成する。 */
export function buildActivity(
  overrides: Partial<Activity> & { id: ActivityId },
): Activity {
  return {
    id: overrides.id,
    title: overrides.title ?? "テストアクティビティ",
    body: overrides.body ?? null,
    startedAt: overrides.startedAt ?? TEST_NOW,
    endedAt: overrides.endedAt ?? null,
    typeId: overrides.typeId ?? null,
    importance: overrides.importance ?? "medium",
    parentId: overrides.parentId ?? null,
    projectIds: overrides.projectIds ?? [],
    tagIds: overrides.tagIds ?? [],
    payments: overrides.payments ?? [],
    orderIndex: overrides.orderIndex ?? 0,
    createdAt: overrides.createdAt ?? TEST_NOW,
    updatedAt: overrides.updatedAt ?? TEST_NOW,
  };
}

/** テスト用のデイリーセパレータを生成する。 */
export function buildDailySeparator(
  overrides: Partial<DailySeparator> & { id: DailySeparatorId },
): DailySeparator {
  return {
    id: overrides.id,
    at: overrides.at ?? `${TEST_DATE}T06:00:00.000Z`,
    note: overrides.note ?? null,
  };
}

/** テスト用のデイリーを生成する。 */
export function buildDaily(
  overrides: Partial<Daily> & { id: DailyId; startBoundary: BoundaryRef },
): Daily {
  return {
    id: overrides.id,
    body: overrides.body ?? null,
    tagIds: overrides.tagIds ?? [],
    startBoundary: overrides.startBoundary,
    endBoundary: overrides.endBoundary ?? null,
    displayStartDate: overrides.displayStartDate,
    displayEndDate: overrides.displayEndDate,
    createdAt: overrides.createdAt ?? TEST_NOW,
    updatedAt: overrides.updatedAt ?? TEST_NOW,
  };
}

/** テスト用の睡眠境界デイリーをDBに投入する。 */
export async function seedDailyWithSleep(
  testDb: KakeiboDB,
  options?: {
    dailyId?: DailyId;
    prevSleepId?: ActivityId;
    nextSleepId?: ActivityId;
    date?: string;
  },
): Promise<{ daily: Daily; sleepPrev: Activity; sleepNext: Activity; sleepType: ActivityType }> {
  const dailyId = options?.dailyId ?? ("daily-1" as DailyId);
  const prevSleepId = options?.prevSleepId ?? ("sleep-prev" as ActivityId);
  const nextSleepId = options?.nextSleepId ?? ("sleep-next" as ActivityId);
  const date = options?.date ?? TEST_DATE;

  const sleepType = buildActivityType({
    id: "type-sleep" as ActivityTypeId,
    name: "就寝",
    isSleep: true,
  });
  const sleepPrev = buildActivity({
    id: prevSleepId,
    title: "前回の睡眠",
    typeId: sleepType.id,
    startedAt: `${date}T00:30:00.000Z`,
    endedAt: `${date}T06:30:00.000Z`,
  });
  const sleepNext = buildActivity({
    id: nextSleepId,
    title: "次の睡眠",
    typeId: sleepType.id,
    startedAt: `${date}T23:30:00.000Z`,
    endedAt: null,
  });

  // displayEndDate = todayYmd() とすることで:
  // - fakeTimers なし のテスト（TC-TLB 等）では今日の日付まで範囲を拡張
  // - fakeTimers あり のテスト（TC-DDB 等）では偽の今日の日付まで範囲を拡張
  const { todayYmd } = await import("@/lib/formatters");
  const daily = buildDaily({
    id: dailyId,
    body: "起床メモ\n本文",
    startBoundary: { kind: "wake", refId: sleepPrev.id },
    endBoundary: { kind: "wake", refId: sleepNext.id },
    displayStartDate: date,
    displayEndDate: todayYmd(),
  });

  await testDb.activityTypes.add(sleepType);
  await testDb.activities.bulkAdd([sleepPrev, sleepNext]);
  await testDb.dailies.add(daily);

  return { daily, sleepPrev, sleepNext, sleepType };
}
