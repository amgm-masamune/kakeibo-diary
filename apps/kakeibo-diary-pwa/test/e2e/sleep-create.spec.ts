import { test, expect } from "./helpers/test";
import { resetDb, ensureTestDailyRecord } from "./helpers/db";

// TC-TLB-05/06 (E2E): 就寝作成

test("TC-TLB-06: 就寝ボタンから就寝を記録できる", async ({ page }) => {
  await page.goto("/");
  await resetDb(page);
  await ensureTestDailyRecord(page);

  await page.getByRole("button", { name: "就寝" }).click();

  await expect(page.getByText("就寝を記録")).toBeVisible();
});
