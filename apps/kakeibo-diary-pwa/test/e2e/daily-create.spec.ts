import { test, expect } from "./helpers/test";
import { resetDb } from "./helpers/db";

// TC-DDB-03 (E2E): 空状態からデイリー作成

test("TC-DDB-03: 空状態からデイリーを作成できる", async ({ page }) => {
  await page.goto("/");
  await resetDb(page);

  await expect(page.getByText("この日の記録はまだありません")).toBeVisible();
  await page.getByRole("button", { name: "記録をはじめる" }).click();

  await expect(page.getByText("日記")).toBeVisible();
});
