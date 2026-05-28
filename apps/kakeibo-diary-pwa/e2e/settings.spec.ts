import { test, expect } from "./helpers/test";

test.describe("設定ページ（/settings）", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/settings");
  });

  test("設定メニューが表示される", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "設定" })).toBeVisible();
  });

  test("種類（ActivityType）への遷移リンクが表示される", async ({ page }) => {
    await expect(
      page.getByRole("link", { name: "種類 (ActivityType)" }),
    ).toBeVisible();
  });

  test("カテゴリ（ProjectCategory）への遷移リンクが表示される", async ({ page }) => {
    await expect(
      page.getByRole("link", { name: "カテゴリ (ProjectCategory)" }),
    ).toBeVisible();
  });

  test("支払いラベル（PaymentLabel）への遷移リンクが表示される", async ({ page }) => {
    await expect(
      page.getByRole("link", { name: "支払いラベル (PaymentLabel)" }),
    ).toBeVisible();
  });

  test("「種類 (ActivityType)」をクリックすると種類管理ページに遷移する", async ({ page }) => {
    await page.getByRole("link", { name: "種類 (ActivityType)" }).click();
    await expect(page).toHaveURL("/settings/activity-types", { timeout: 30_000 });
  });

  test("「支払いラベル (PaymentLabel)」をクリックすると支払いラベル管理ページに遷移する", async ({
    page,
  }) => {
    await page.getByRole("link", { name: "支払いラベル (PaymentLabel)" }).click();
    await expect(page).toHaveURL("/settings/payment-labels", { timeout: 30_000 });
  });
});

test.describe("アクティビティ種類管理（/settings/activity-types）", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/settings/activity-types");
  });

  test("種類管理ページが表示される", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "種類 (ActivityType)" })).toBeVisible();
  });

  test("シードデータの種類が表示される（就寝・朝食など）", async ({ page }) => {
    // seedIfEmpty で投入されるデータ
    await expect(page.getByText("就寝")).toBeVisible();
    await expect(page.getByText("朝食")).toBeVisible();
    await expect(page.getByText("支払い")).toBeVisible();
  });

  test("新しい種類を追加できる", async ({ page }) => {
    const newTypeName = "E2Eテスト種類";
    await page.getByPlaceholder("名前を入力して追加").fill(newTypeName);
    await page.getByRole("button", { name: "追加" }).click();
    await expect(page.getByText(newTypeName)).toBeVisible();
  });

  test("追加した種類を削除できる", async ({ page }) => {
    const typeName = "削除テスト種類";

    // まず追加する
    await page.getByPlaceholder("名前を入力して追加").fill(typeName);
    await page.getByRole("button", { name: "追加" }).click();
    await expect(page.getByText(typeName)).toBeVisible();

    // 削除確認ダイアログを受け取る
    page.on("dialog", async (dialog) => {
      expect(dialog.message()).toContain(typeName);
      await dialog.accept();
    });

    // 追加したアイテムの行で削除ボタンをクリック
    const itemRow = page.locator("div").filter({ hasText: typeName }).last();
    await itemRow.getByRole("button", { name: "削除" }).click();
    await expect(page.getByText(typeName)).not.toBeVisible();
  });

  test("種類を編集できる", async ({ page }) => {
    const originalName = "編集テスト種類";
    const updatedName = "編集後の種類名";

    // 追加
    await page.getByPlaceholder("名前を入力して追加").fill(originalName);
    await page.getByRole("button", { name: "追加" }).click();
    await expect(page.getByText(originalName)).toBeVisible();

    // 編集ボタンをクリック（追加したアイテムの行）
    const itemRow = page.locator("div").filter({ hasText: originalName }).last();
    await itemRow.getByRole("button", { name: "編集" }).click();

    // 編集中は「名前を入力して追加」以外の text input が現れる
    const editInput = page.locator('input[type="text"]:not([placeholder])');
    await editInput.fill(updatedName);
    await page.getByRole("button", { name: "保存" }).click();

    await expect(page.getByText(updatedName)).toBeVisible();
    await expect(page.getByText(originalName)).not.toBeVisible();
  });
});

test.describe("支払いラベル管理（/settings/payment-labels）", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/settings/payment-labels");
  });

  test("支払いラベル管理ページが表示される", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "支払いラベル (PaymentLabel)" }),
    ).toBeVisible();
  });

  test("シードデータの支払いラベルが表示される（食費・交通費など）", async ({ page }) => {
    await expect(page.getByText("食費")).toBeVisible();
    await expect(page.getByText("交通費")).toBeVisible();
    await expect(page.getByText("娯楽")).toBeVisible();
  });

  test("新しい支払いラベルを追加できる", async ({ page }) => {
    const labelName = "E2Eテストラベル";
    await page.getByPlaceholder("名前を入力して追加").fill(labelName);
    await page.getByRole("button", { name: "追加" }).click();
    await expect(page.getByText(labelName)).toBeVisible();
  });

  test("追加した支払いラベルを削除できる", async ({ page }) => {
    const labelName = "削除テストラベル";

    await page.getByPlaceholder("名前を入力して追加").fill(labelName);
    await page.getByRole("button", { name: "追加" }).click();
    await expect(page.getByText(labelName)).toBeVisible();

    page.on("dialog", async (dialog) => {
      await dialog.accept();
    });

    const itemRow = page.locator("div").filter({ hasText: labelName }).last();
    await itemRow.getByRole("button", { name: "削除" }).click();
    await expect(page.getByText(labelName)).not.toBeVisible();
  });

  test("Enter キーで支払いラベルを追加できる", async ({ page }) => {
    const labelName = "Enterキーテストラベル";
    await page.getByPlaceholder("名前を入力して追加").fill(labelName);
    await page.getByPlaceholder("名前を入力して追加").press("Enter");
    await expect(page.getByText(labelName)).toBeVisible();
  });
});

test.describe("カテゴリ管理（/settings/categories）", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/settings/categories");
  });

  test("カテゴリ管理ページが表示される", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "カテゴリ (ProjectCategory)" }),
    ).toBeVisible();
  });

  test("シードデータのカテゴリが表示される（旅行・大学生活など）", async ({ page }) => {
    await expect(page.getByText("旅行")).toBeVisible();
    await expect(page.getByText("大学生活")).toBeVisible();
    await expect(page.getByText("仕事")).toBeVisible();
  });

  test("新しいカテゴリを追加できる", async ({ page }) => {
    const categoryName = "E2Eテストカテゴリ";
    await page.getByPlaceholder("名前を入力して追加").fill(categoryName);
    await page.getByRole("button", { name: "追加" }).click();
    await expect(page.getByText(categoryName)).toBeVisible();
  });
});
