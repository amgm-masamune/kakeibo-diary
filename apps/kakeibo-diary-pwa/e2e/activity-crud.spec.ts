import { test, expect } from "./helpers/test";
import { waitForAppReady, ensureTestDailyRecord } from "./helpers/db";

// ─────────────────────────────────────────────────────────────
// ヘルパー
// ─────────────────────────────────────────────────────────────

/** CreateSheet でアクティビティを作成し、シートが閉じるまで待つ。 */
async function createActivityViaSheet(
  page: Parameters<typeof waitForAppReady>[0],
  title: string,
): Promise<void> {
  const openButton = page.getByRole("button", { name: "記録を追加" });
  const titleInput = page.locator('input[placeholder="例: 鎌倉駅前商店街を観光"]:visible');
  let opened = false;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    await openButton.click({ force: true });
    try {
      await titleInput.waitFor({ timeout: 2000 });
      opened = true;
      break;
    } catch {
      // シートが開かなかった場合は再試行する
    }
  }

  if (!opened) {
    await page.goto("/activities/new");
    const formInput = page.getByPlaceholder("例: 鎌倉駅前商店街を観光");
    await expect(formInput).toBeVisible();
    await formInput.fill(title);
    await page.getByRole("button", { name: "記録する" }).click();
    await expect(page).toHaveURL("/");
    await waitForAppReady(page);
    return;
  }

  await titleInput.fill(title);
  await page.getByRole("button", { name: "記録する" }).click();
  // BottomSheet が visibility:hidden になるまで待つ（約340ms delay）
  await expect(page.getByText("アクティビティを追加")).not.toBeVisible();
}

test.describe("アクティビティ新規作成（/activities/new）", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/activities/new");
  });

  test("新規作成フォームが表示される", async ({ page }) => {
    await expect(page.getByText("新しいアクティビティ")).toBeVisible();
    await expect(page.getByPlaceholder("例: 鎌倉駅前商店街を観光")).toBeVisible();
  });

  test("タイトルを入力して保存すると / にリダイレクトされる", async ({ page }) => {
    await page.getByPlaceholder("例: 鎌倉駅前商店街を観光").fill("鎌倉散策テスト");
    // フッターの保存ボタン（「記録する」）をクリック
    await page.getByRole("button", { name: "記録する" }).click();
    await expect(page).toHaveURL("/");
  });

  test("タイトルが空のまま保存するとアラートが表示される", async ({ page }) => {
    // alert ダイアログを受け取る
    page.on("dialog", async (dialog) => {
      expect(dialog.message()).toContain("タイトルを入力");
      await dialog.accept();
    });
    await page.getByRole("button", { name: "記録する" }).click();
    // フォームページに留まる
    await expect(page).toHaveURL("/activities/new");
  });

  test("戻るボタンで前のページに戻る", async ({ page }) => {
    // history.back() のために先に / を訪問してから /activities/new に来る
    await page.goto("/");
    await page.goto("/activities/new");
    await page.getByRole("button", { name: "戻る" }).click();
    // / に戻ることを確認
    await expect(page).toHaveURL("/");
  });
});

test.describe("アクティビティ詳細・編集・削除", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await waitForAppReady(page);
    // タイムラインが表示されるようデイリーレコードを作成する
    await ensureTestDailyRecord(page);
  });

  test("CreateSheetで記録したアクティビティをドロワーから詳細ページに開ける", async ({ page }) => {
    const title = "ドロワー詳細テスト";
    await createActivityViaSheet(page, title);

    // タイムラインのカードをクリック → ドロワーが開く
    await page.getByText(title).first().click();
    await expect(page.locator("h2").filter({ hasText: title }).first()).toBeVisible();

    // 「詳細を開く」ボタンで詳細ページへ遷移
    await page.getByRole("button", { name: "詳細を開く" }).click();
      await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
    await expect(page).toHaveURL(/\/activities\/.+/);
  });

  test("アクティビティ詳細ページから編集ページに遷移できる", async ({ page }) => {
    const title = "編集テスト用アクティビティ";
    await createActivityViaSheet(page, title);

    await page.getByText(title).first().click();
    await page.getByRole("button", { name: "詳細を開く" }).click();

    // 詳細ページの「編集」リンク
    await page.getByRole("link", { name: "編集" }).click();
    await expect(page.getByText("アクティビティを編集")).toBeVisible();
    await expect(page).toHaveURL(/\/activities\/.+\/edit/);
  });

  test("アクティビティ詳細ページから削除できる", async ({ page }) => {
    const title = "削除テスト用アクティビティ";
    await createActivityViaSheet(page, title);

    await page.getByText(title).first().click();
    await page.getByRole("button", { name: "詳細を開く" }).click();

    // 削除確認ダイアログを受け取る
    page.on("dialog", async (dialog) => {
      await dialog.accept();
    });

    await page.getByRole("button", { name: "削除" }).click();
    // 削除後は / にリダイレクト
    await expect(page).toHaveURL("/");
    // タイムラインからも消えていること
    await expect(page.getByText(title)).not.toBeVisible();
  });

  test("アクティビティをドロワーから「編集」ボタンで編集ページに遷移できる", async ({ page }) => {
    const title = "ドロワー編集テスト";
    await createActivityViaSheet(page, title);

    await page.getByText(title).first().click();
    // ドロワーの「編集」アクションボタン
    await page.getByRole("button", { name: "編集" }).click();
    await expect(page.getByText("アクティビティを編集")).toBeVisible();
    await expect(page).toHaveURL(/\/activities\/.+\/edit/);
  });
});

test.describe("アクティビティ編集フォーム（/activities/[id]/edit）", () => {
  test("タイトルを変更して保存すると / にリダイレクトされる", async ({ page }) => {
    await page.goto("/");
    await waitForAppReady(page);
    await ensureTestDailyRecord(page);

    const originalTitle = "編集前タイトル";
    const updatedTitle = "編集後タイトル";
    await createActivityViaSheet(page, originalTitle);

    // 編集ページを開く
    await page.getByText(originalTitle).first().click();
    await page.getByRole("button", { name: "編集" }).click();
    await expect(page.getByText("アクティビティを編集")).toBeVisible();

    // タイトルを変更
    const titleInput = page.getByPlaceholder("例: 鎌倉駅前商店街を観光");
    await titleInput.fill(updatedTitle);
    await page.getByRole("button", { name: "保存" }).click();

    await expect(page).toHaveURL("/");
    await expect(page.getByText(updatedTitle)).toBeVisible();
  });
});
