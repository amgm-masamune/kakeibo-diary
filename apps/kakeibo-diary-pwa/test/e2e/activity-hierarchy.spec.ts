import { test, expect } from "./helpers/test";
import { resetDb } from "./helpers/db";

// TC-AAB-04/13/14 (E2E): 階層作成フロー

test("TC-AAB-14: アクティビティを階層で作成できる", async ({ page }) => {
  await page.goto("/");
  await resetDb(page);

  await page.getByRole("button", { name: "記録をはじめる" }).click();

  await page.getByRole("button", { name: "記録を追加" }).click();
  await page.getByLabel("アクティビティ名").fill("ルート");
  await page.getByRole("button", { name: "閉じる" }).click();

  await page.getByRole("button", { name: "記録を追加" }).click();
  await page.getByRole("button", { name: "子に追加" }).click();
  await page.getByLabel("アクティビティ名").fill("子");
  await page.getByRole("button", { name: "閉じる" }).click();

  await expect(page.getByText("ルート")).toBeVisible();
  await expect(page.getByText("子")).toBeVisible();
});
