import { KakeiboDB, __setDbForTests } from "@/lib/db";
import { newActivityPresetId, newActivityTypeId } from "@/lib/domain/ids";
import type { ActivityPreset, ActivityType } from "@/lib/domain/types";

/** テスト用のアクティビティプリセット初期データ。TC-TLB-03 等で必要。 */
function buildTestPresets(): ActivityPreset[] {
  const now = new Date().toISOString();
  return [
    { id: newActivityPresetId(), name: "コーヒー", title: "コーヒー", projectIds: [], isPaymentPreset: true, orderIndex: 0, usageCount: 0, isUserDefined: false, createdAt: now, updatedAt: now },
    { id: newActivityPresetId(), name: "移動", title: "移動", projectIds: [], isPaymentPreset: false, orderIndex: 1, usageCount: 0, isUserDefined: false, createdAt: now, updatedAt: now },
    { id: newActivityPresetId(), name: "朝食", title: "朝食", projectIds: [], defaultDurationMinutes: 30, isPaymentPreset: false, orderIndex: 2, usageCount: 0, isUserDefined: false, createdAt: now, updatedAt: now },
    { id: newActivityPresetId(), name: "ルーティーン", title: "ルーティーン", projectIds: [], isPaymentPreset: false, orderIndex: 3, usageCount: 0, isUserDefined: false, createdAt: now, updatedAt: now },
  ];
}

/** テスト用の就寝以外のアクティビティタイプ初期データ。TC-DRW-05 等で必要。 */
function buildTestActivityTypes(): ActivityType[] {
  return [
    { id: newActivityTypeId(), name: "移動", parentId: null, color: "#9FB8D9", icon: null, isSleep: false, isPayment: false, isUserDefined: false },
    { id: newActivityTypeId(), name: "支払い", parentId: null, color: "#D9A1C9", icon: null, isSleep: false, isPayment: true, isUserDefined: false },
  ];
}

/** テスト用のDBを生成して差し替える。 */
export async function setupTestDb(): Promise<KakeiboDB> {
  const testDb = new KakeiboDB();
  await testDb.open();
  __setDbForTests(testDb);
  // アクティビティプリセットの初期データを投入（TC-TLB-03 等で必要）
  const presetCount = await testDb.activityPresets.count();
  if (presetCount === 0) {
    await testDb.activityPresets.bulkAdd(buildTestPresets());
  }
  // 就寝以外のアクティビティタイプを投入（TC-DRW-05 等で必要）
  const typeCount = await testDb.activityTypes.count();
  if (typeCount === 0) {
    await testDb.activityTypes.bulkAdd(buildTestActivityTypes());
  }
  return testDb;
}

/** テスト用のDBを削除して初期化する。 */
export async function cleanupTestDb(testDb: KakeiboDB): Promise<void> {
  // React アンマウント後も残る liveQuery / fire-and-forget の書き込み（例: 起床フロー）が
  // DB クローズ後に発火すると DatabaseClosedError（未処理リジェクト）となり、
  // 並列フルラン時に無関係なテストを巻き込んで失敗させる（テストインフラ起因）。
  // DB を削除する前に保留中の非同期処理を排出して沈静化する。
  for (let i = 0; i < 5; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  await testDb.delete();
  __setDbForTests(null);
}
