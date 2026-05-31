import { test, expect } from "./helpers/test";
import { resetDb } from "./helpers/db";

// TC-DDB-03 (E2E): 空状態からデイリー作成

test("TC-DDB-03: 空状態からデイリーを作成できる", async ({ page }) => {
  await page.goto("/");
  await resetDb(page);

  // 空状態を確認
  await expect(page.getByText("この日の記録はまだありません")).toBeVisible();

  // 起床フローを開始
  await page.getByRole("button", { name: "1日を始める（起床）" }).click();

  // StartDayDialog: 就寝なしのケース
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByText("就寝がありません。作成しますか？")).toBeVisible();
  await page.getByRole("button", { name: "作成しない" }).click();

  // DailyDrawerが開き「日記」セクションが表示される
  await expect(page.getByText("日記")).toBeVisible();

  // 完了ボタンで確定して閉じる（ロールバックしない）
  await page.getByRole("button", { name: "完了" }).click();

  // デイリーが作成されたことを確認（「1日を始める」ボタンが消えている）
  await expect(page.getByRole("button", { name: "1日を始める（起床）" })).not.toBeVisible();
});
