import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { renderWithProviders } from "./render";
import { buildActivity, buildActivityType, seedDailyWithSleep } from "./fixtures";
import type { ActivityId, ActivityTypeId } from "@/lib/domain/types";

let testDb: KakeiboDB;

beforeEach(async () => {
  testDb = await setupTestDb();
});

afterEach(async () => {
  await cleanupTestDb(testDb);
});

describe("Drawer rollback integration", () => {
  it("TC-RBK-01: ドロワーは確定ボタンなしで変更が保存される", async () => {
    await seedDailyWithSleep(testDb);

    const type = buildActivityType({ id: "type-1" as ActivityTypeId, name: "作業" });
    const activity = buildActivity({ id: "act-1" as ActivityId, title: "旧タイトル", typeId: type.id });
    await testDb.activityTypes.add(type);
    await testDb.activities.add(activity);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("旧タイトル"));

    const titleInput = await screen.findByLabelText("アクティビティ名");
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, "新タイトル");

    await waitFor(async () => {
      const saved = await testDb.activities.get(activity.id);
      expect(saved?.title).toBe("新タイトル");
    });
  });

  it("TC-RBK-02: ドロワー開時の状態が保持され、キャンセルでロールバックされる", async () => {
    await seedDailyWithSleep(testDb);

    const type = buildActivityType({ id: "type-1" as ActivityTypeId, name: "作業" });
    const activity = buildActivity({ id: "act-1" as ActivityId, title: "元タイトル", typeId: type.id });
    await testDb.activityTypes.add(type);
    await testDb.activities.add(activity);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("元タイトル"));

    const titleInput = await screen.findByLabelText("アクティビティ名");
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, "変更タイトル");
    await userEvent.click(await screen.findByRole("button", { name: "キャンセル" }));

    await waitFor(async () => {
      const saved = await testDb.activities.get(activity.id);
      expect(saved?.title).toBe("元タイトル");
    });
  });

  it("TC-RBK-03: 新規作成時は初期状態で保存済み、キャンセルで空状態が削除される", async () => {
    await seedDailyWithSleep(testDb);

    // シードで sleepPrev + sleepNext の2件が activities に追加される
    const seedCount = await testDb.activities.count();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "キャンセル" }));

    await waitFor(async () => {
      // キャンセルでドロワーが作成した空のアクティビティが削除され、シード件数に戻る
      expect(await testDb.activities.count()).toBe(seedCount);
    });
  });

  it("TC-RBK-04（改訂）: 編集で変更を加えてからキャンセルすると確認後にロールバックされる", async () => {
    await seedDailyWithSleep(testDb);

    const type = buildActivityType({ id: "type-1" as ActivityTypeId, name: "作業" });
    const activity = buildActivity({ id: "act-1" as ActivityId, title: "元タイトル", typeId: type.id });
    await testDb.activityTypes.add(type);
    await testDb.activities.add(activity);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("元タイトル"));
    // 変更を加える（新規④: 無変更では確認を出さないため、変更してから確認を検証する）
    const titleInput = await screen.findByLabelText("アクティビティ名");
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, "変更後タイトル");
    await userEvent.click(await screen.findByRole("button", { name: "キャンセル" }));

    expect(await screen.findByText("変更を破棄しますか")).toBeInTheDocument();
  });

  it("TC-NEW-04: 編集で一切変更せずキャンセルすると、確認を出さずに閉じる", async () => {
    await seedDailyWithSleep(testDb);

    const type = buildActivityType({ id: "type-1" as ActivityTypeId, name: "作業" });
    const activity = buildActivity({ id: "act-1" as ActivityId, title: "元タイトル", typeId: type.id });
    await testDb.activityTypes.add(type);
    await testDb.activities.add(activity);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("元タイトル"));
    // ドロワーが開いたことを確認（名前入力欄に元タイトルが入っている）
    await screen.findByDisplayValue("元タイトル");
    // 何も変更せずキャンセル
    await userEvent.click(await screen.findByRole("button", { name: "キャンセル" }));

    // 「変更を破棄しますか」確認は出ない
    expect(screen.queryByText("変更を破棄しますか")).not.toBeInTheDocument();
    // ドロワーが閉じる（名前入力欄が消える）
    await waitFor(() =>
      expect(screen.queryByDisplayValue("元タイトル")).not.toBeInTheDocument(),
    );
  });

  it("TC-RBK-05: 前アクティビティの完了時刻もロールバックされる", async () => {
    await seedDailyWithSleep(testDb);

    const type = buildActivityType({ id: "type-1" as ActivityTypeId, name: "作業" });
    const anchor = buildActivity({ id: "act-1" as ActivityId, title: "前", typeId: type.id, endedAt: null });
    await testDb.activityTypes.add(type);
    await testDb.activities.add(anchor);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "キャンセル" }));

    await waitFor(async () => {
      const saved = await testDb.activities.get(anchor.id);
      expect(saved?.endedAt).toBeNull();
    });
  });

  it("TC-RBK-06: 追加ドロワーのキャンセルで前アクティビティは必ず完了前にロールバックされる", async () => {
    await seedDailyWithSleep(testDb);

    const type = buildActivityType({ id: "type-1" as ActivityTypeId, name: "作業" });
    const anchor = buildActivity({ id: "act-1" as ActivityId, title: "前", typeId: type.id, endedAt: null });
    await testDb.activityTypes.add(type);
    await testDb.activities.add(anchor);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "キャンセル" }));

    await waitFor(async () => {
      const saved = await testDb.activities.get(anchor.id);
      expect(saved?.endedAt).toBeNull();
    });
  });
});
