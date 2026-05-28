import type { Page } from "@playwright/test";

/**
 * IndexedDB (kakeibo-diary) を削除してページをリロードし、
 * DbInit の seedIfEmpty が完了してアプリが操作可能になるまで待機する。
 *
 * 同一ファイル内の複数テストでDBをリセットしたい場合に使う。
 * Playwright はデフォルトでテストごとに新しいブラウザコンテキストを作成するため、
 * 異なるファイルのテスト間は自動的に分離される。
 */
export async function resetDb(page: Page): Promise<void> {
  await page.evaluate(() => {
    return new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase("kakeibo-diary");
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      req.onblocked = () => resolve();
    });
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForAppReady(page);
}

/**
 * アプリが起動して操作可能な状態になるまで待機する。
 * FAB（記録を追加ボタン）が表示されれば React ハイドレーションとシード完了の目安となる。
 */
export async function waitForAppReady(page: Page): Promise<void> {
  await page.waitForSelector('[aria-label="記録を追加"][data-ready="true"]', { timeout: 30_000 });
}

/**
 * タイムラインが表示されるよう、テスト用のデイリーレコードを IndexedDB に直接挿入する。
 * DailyPage は daily レコードが存在しないと EmptyDay を表示するため、
 * このヘルパーを呼んだ後に page.reload() が必要。
 *
 * 既にデイリーレコードが存在する場合は何もしない（冪等）。
 */
export async function ensureTestDailyRecord(page: Page): Promise<void> {
  await page.evaluate(async () => {
    // indexedDB.databases() で "kakeibo-diary" が現れるまでポーリングする。
    // これは DB を開かずに存在確認できるため Dexie の初期化を妨げない。
    // DB がリストに現れた後 open() すると、Dexie の upgrade 中なら block されて
    // upgrade 完了後に onsuccess が発火する（IndexedDB 仕様による排他制御）。
    await new Promise<void>((resolve) => {
      const check = (): void => {
        void (indexedDB as IDBFactory & { databases(): Promise<{ name?: string; version?: number }[]> })
          .databases()
          .then((dbs) => {
            if (dbs.some((d) => d.name === "kakeibo-diary")) {
              resolve();
            } else {
              setTimeout(check, 100);
            }
          });
      };
      check();
    });

    // DB を開く — Dexie の upgrade 中であれば block されて完了後に onsuccess が発火する
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open("kakeibo-diary");
      req.onsuccess = () => resolve(req.result as IDBDatabase);
      req.onerror = () => reject(req.error);
      req.onupgradeneeded = () => {
        // databases() 確認後でも upgrade が発火した場合（DB が不完全）は abort して例外
        (req.transaction as IDBTransaction | null)?.abort();
        reject(new Error("Unexpected DB upgrade in ensureTestDailyRecord"));
      };
    });

    // 既にセパレーターが存在すれば何もしない
    const existingCount = await new Promise<number>((resolve) => {
      const tx = database.transaction("dailySeparators", "readonly");
      const req = tx.objectStore("dailySeparators").count();
      req.onsuccess = () => resolve(req.result as number);
    });

    if (existingCount > 0) {
      database.close();
      return;
    }

    const now = new Date();
    const startTime = new Date(now.getTime() - 8 * 60 * 60 * 1000).toISOString();
    const nowIso = now.toISOString();
    const sepId = `sep-e2e-${Date.now()}`;
    const dailyId = `daily-e2e-${Date.now()}`;

    // セパレーターを追加
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction("dailySeparators", "readwrite");
      tx.objectStore("dailySeparators").add({ id: sepId, at: startTime, note: null });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    // セパレーター起点のデイリーを追加
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction("dailies", "readwrite");
      tx.objectStore("dailies").add({
        id: dailyId,
        body: null,
        tagIds: [],
        startBoundary: { kind: "separator", refId: sepId },
        endBoundary: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    database.close();
  });

  // Dexie の live query は直接 IndexedDB 操作を検知しないためリロードが必要
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector('[aria-label="記録を追加"]', { timeout: 30_000 });
}
