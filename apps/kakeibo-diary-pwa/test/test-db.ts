import { KakeiboDB, __setDbForTests } from "@/lib/db";

/** テスト用のDBを生成して差し替える。 */
export async function setupTestDb(): Promise<KakeiboDB> {
  const testDb = new KakeiboDB();
  await testDb.open();
  __setDbForTests(testDb);
  return testDb;
}

/** テスト用のDBを削除して初期化する。 */
export async function cleanupTestDb(testDb: KakeiboDB): Promise<void> {
  await testDb.delete();
  __setDbForTests(null);
}
