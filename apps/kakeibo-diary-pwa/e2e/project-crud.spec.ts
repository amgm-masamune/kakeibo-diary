import { test, expect } from "./helpers/test";
import { waitForAppReady } from "./helpers/db";

test.describe("プロジェクト一覧（/projects）", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/projects");
  });

  test("プロジェクト一覧ページが表示される", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "プロジェクト" })).toBeVisible();
  });

  test("プロジェクトがない場合はエンプティ表示になる", async ({ page }) => {
    await expect(page.getByText("プロジェクトはまだありません")).toBeVisible();
  });

  test("「＋ 新規」リンクが表示される", async ({ page }) => {
    await expect(page.getByRole("link", { name: "＋ 新規" })).toBeVisible();
  });

  test("「＋ 新規」をクリックすると新規作成ページに遷移する", async ({ page }) => {
    await page.getByRole("link", { name: "＋ 新規" }).click();
    await expect(page).toHaveURL("/projects/new", { timeout: 30_000 });
    await expect(page.getByText("プロジェクトを追加")).toBeVisible();
  });
});

test.describe("プロジェクト新規作成（/projects/new）", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/projects/new");
  });

  test("新規作成フォームが表示される", async ({ page }) => {
    await expect(page.getByText("プロジェクトを追加")).toBeVisible();
    await expect(page.getByPlaceholder("プロジェクト名")).toBeVisible();
  });

  test("タイトルが空のとき保存ボタンが無効になっている", async ({ page }) => {
    // ProjectEditor は title.trim() が空のとき isSaveDisabled = true
    const saveBtn = page.getByRole("button", { name: "保存" });
    await expect(saveBtn).toBeDisabled();
  });

  test("タイトルを入力すると保存ボタンが有効になる", async ({ page }) => {
    await page.getByPlaceholder("プロジェクト名").fill("テストプロジェクト");
    const saveBtn = page.getByRole("button", { name: "保存" });
    await expect(saveBtn).toBeEnabled();
  });

  test("タイトルを入力して保存すると /projects に戻る", async ({ page }) => {
    await page.goto("/projects");
    await page.getByRole("link", { name: "＋ 新規" }).click();
    await page.getByPlaceholder("プロジェクト名").fill("鎌倉旅行プロジェクト");
    await page.getByRole("button", { name: "保存" }).click();
    // router.back() → /projects に戻る
    await expect(page).toHaveURL("/projects", { timeout: 30_000 });
    await expect(page.getByText("鎌倉旅行プロジェクト")).toBeVisible();
  });
});

test.describe("プロジェクト詳細・編集", () => {
  test.beforeEach(async ({ page }) => {
    // プロジェクト一覧経由で新規作成してから詳細を確認する
    await page.goto("/projects");
    await page.getByRole("link", { name: "＋ 新規" }).click();
    await page.getByPlaceholder("プロジェクト名").fill("詳細確認プロジェクト");
    await page.getByRole("button", { name: "保存" }).click();
    await expect(page).toHaveURL("/projects", { timeout: 30_000 });
  });

  test("プロジェクトをクリックすると詳細ページに遷移する", async ({ page }) => {
    await page.getByText("詳細確認プロジェクト").click();
    await expect(page).toHaveURL(/\/projects\/.+/, { timeout: 30_000 });
    await expect(page.getByRole("heading", { name: "詳細確認プロジェクト" })).toBeVisible();
  });

  test("プロジェクト詳細から編集ページに遷移できる", async ({ page }) => {
    await page.getByText("詳細確認プロジェクト").click();
    await expect(page).toHaveURL(/\/projects\/.+/, { timeout: 30_000 });
    // プロジェクト読み込み完了を待ってから編集リンクをクリック
    await expect(page.getByRole("heading", { name: "詳細確認プロジェクト" })).toBeVisible({ timeout: 15_000 });
    await page.getByRole("link", { name: "編集" }).click();
    await expect(page).toHaveURL(/\/projects\/.+\/edit/, { timeout: 30_000 });
    await expect(page.getByText("プロジェクトを編集")).toBeVisible();
  });

  test("プロジェクト名を変更して保存すると詳細ページに反映される", async ({ page }) => {
    await page.getByText("詳細確認プロジェクト").click();
    await expect(page).toHaveURL(/\/projects\/.+/, { timeout: 30_000 });
    // プロジェクト読み込み完了を待ってから編集リンクをクリック
    await expect(page.getByRole("heading", { name: "詳細確認プロジェクト" })).toBeVisible({ timeout: 15_000 });
    await page.getByRole("link", { name: "編集" }).click();
    await expect(page).toHaveURL(/\/projects\/.+\/edit/, { timeout: 30_000 });

    const titleInput = page.getByPlaceholder("プロジェクト名");
    await titleInput.fill("名称変更後プロジェクト");
    await page.getByRole("button", { name: "保存" }).click();

    // 保存後は詳細ページに戻る（router.back()）
    await expect(page).toHaveURL(/\/projects\/.+/, { timeout: 30_000 });
    await expect(page.getByRole("heading", { name: "名称変更後プロジェクト" })).toBeVisible();
  });

  test("プロジェクト詳細にアーカイブボタンが表示される", async ({ page }) => {
    await page.getByText("詳細確認プロジェクト").click();
    await expect(page).toHaveURL(/\/projects\/.+/, { timeout: 30_000 });
    await expect(page.getByRole("button", { name: "アーカイブ" })).toBeVisible();
  });
});

test.describe("プロジェクトとアクティビティの連携", () => {
  test("デイリー画面からBottomNavでプロジェクト一覧に遷移できる", async ({ page }) => {
    await page.goto("/");
    await waitForAppReady(page);
    await page.getByRole("link", { name: "プロジェクト" }).click();
    await expect(page).toHaveURL("/projects", { timeout: 30_000 });
    await expect(page.getByRole("heading", { name: "プロジェクト" })).toBeVisible();
  });
});
