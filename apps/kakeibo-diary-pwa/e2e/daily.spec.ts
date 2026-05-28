import { test, expect } from "./helpers/test";
import { waitForAppReady } from "./helpers/db";

test.describe("デイリー画面", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await waitForAppReady(page);
  });

  // ─────────────────────────────────────────────────────────────
  // 基本表示
  // ─────────────────────────────────────────────────────────────

  test("メインナビゲーションが表示される", async ({ page }) => {
    const nav = page.getByRole("navigation", { name: "メインナビゲーション" });
    await expect(nav).toBeVisible();
    await expect(nav.getByRole("link", { name: "デイリー" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "プロジェクト" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "設定" })).toBeVisible();
  });

  test("FAB（記録を追加）ボタンが表示される", async ({ page }) => {
    await expect(page.getByRole("button", { name: "記録を追加" })).toBeVisible();
  });

  test("月ヘッダーが表示され、年と月が含まれている", async ({ page }) => {
    const now = new Date();
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, "0");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(year);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(month);
  });

  // ─────────────────────────────────────────────────────────────
  // カレンダーモード切り替え
  // ─────────────────────────────────────────────────────────────

  test("月カレンダーを開く・閉じるトグルが機能する", async ({ page }) => {
    const toggleBtn = page.getByRole("button", { name: "月カレンダーを開く" });
    await expect(toggleBtn).toBeVisible();
    await expect(toggleBtn).toHaveAttribute("aria-expanded", "false");

    // 月カレンダーを開く
    await toggleBtn.click();
    await expect(page.getByRole("button", { name: "月カレンダーを閉じる" })).toBeVisible();
    await expect(page.getByRole("button", { name: "月カレンダーを閉じる" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    // 月カレンダーを閉じる
    await page.getByRole("button", { name: "月カレンダーを閉じる" }).click();
    await expect(page.getByRole("button", { name: "月カレンダーを開く" })).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────
  // CreateSheet（クイック記録）
  // ─────────────────────────────────────────────────────────────

  test("FABをクリックするとアクティビティ追加シートが開く", async ({ page }) => {
    await page.getByRole("button", { name: "記録を追加" }).click();
    await expect(page.getByText("アクティビティを追加")).toBeVisible();
    await expect(
      page.locator('input[placeholder="例: 鎌倉駅前商店街を観光"]:visible'),
    ).toBeVisible();
  });

  test("CreateSheet：キャンセルボタンでシートを閉じられる", async ({ page }) => {
    await page.getByRole("button", { name: "記録を追加" }).click();
    await expect(page.getByText("アクティビティを追加")).toBeVisible();

    await page.getByRole("button", { name: "キャンセル" }).click();
    await expect(page.getByText("アクティビティを追加")).not.toBeVisible();
  });

  test("CreateSheet：タイトルを入力して記録するとシートが閉じる", async ({ page }) => {
    await page.getByRole("button", { name: "記録を追加" }).click();
    await page.locator('input[placeholder="例: 鎌倉駅前商店街を観光"]:visible').fill("鎌倉散策");
    await page.getByRole("button", { name: "記録する" }).click();

    // シートが閉じることを確認
    await expect(page.getByText("アクティビティを追加")).not.toBeVisible();
  });

  test("CreateSheet：タイトルが空のとき「記録する」ボタンは機能しない", async ({ page }) => {
    await page.getByRole("button", { name: "記録を追加" }).click();
    // タイトルを入力しないまま「記録する」をクリック
    await page.getByRole("button", { name: "記録する" }).click();
    // シートは開いたまま
    await expect(page.getByText("アクティビティを追加")).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────
  // ナビゲーション遷移
  // ─────────────────────────────────────────────────────────────

  test("BottomNavの「プロジェクト」タブでプロジェクト一覧に遷移する", async ({ page }) => {
    await page.getByRole("link", { name: "プロジェクト" }).click();
    await expect(page).toHaveURL("/projects", { timeout: 30_000 });
  });

  test("BottomNavの「設定」タブで設定ページに遷移する", async ({ page }) => {
    await page.getByRole("link", { name: "設定" }).click();
    await expect(page).toHaveURL("/settings", { timeout: 30_000 });
  });
});
