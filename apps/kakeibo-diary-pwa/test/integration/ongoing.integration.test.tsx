import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { screen } from "@testing-library/react";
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

describe("Ongoing badge integration", () => {
  it("TC-RPL-01: 進行中ボタンに常時リップルアニメーションが動いている", async () => {
    await seedDailyWithSleep(testDb);

    const type = buildActivityType({ id: "type-1" as ActivityTypeId, name: "作業" });
    const activity = buildActivity({
      id: "act-1" as ActivityId,
      title: "進行中の作業",
      typeId: type.id,
      endedAt: null,
    });

    await testDb.activityTypes.add(type);
    await testDb.activities.add(activity);

    renderWithProviders(<DailyPage />);

    const badge = await screen.findByText("進行中");
    expect(badge).toHaveClass("ripple");
  });

  it("TC-RPL-02: 進行中ボタンを押すと基準アクティビティのドロワーが開く", async () => {
    await seedDailyWithSleep(testDb);

    const type = buildActivityType({ id: "type-1" as ActivityTypeId, name: "作業" });
    const activity = buildActivity({
      id: "act-1" as ActivityId,
      title: "進行中の作業",
      typeId: type.id,
      endedAt: null,
    });

    await testDb.activityTypes.add(type);
    await testDb.activities.add(activity);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("進行中"));

    // 開始/終了直上のアクティビティ名表示は廃止（バグ⑤）。
    // 名前は最上部の入力欄（display value）で確認する。
    expect(await screen.findByDisplayValue("進行中の作業")).toBeInTheDocument();
  });

  it("TC-FIX-05: 編集ドロワーでアクティビティ名は入力欄のみに表示され、テキストとして重複表示されない", async () => {
    await seedDailyWithSleep(testDb);

    const type = buildActivityType({ id: "type-1" as ActivityTypeId, name: "作業" });
    const activity = buildActivity({
      id: "act-1" as ActivityId,
      title: "重複しない名前",
      typeId: type.id,
      endedAt: null,
    });

    await testDb.activityTypes.add(type);
    await testDb.activities.add(activity);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("進行中"));

    // 入力欄には名前が入っている
    expect(await screen.findByDisplayValue("重複しない名前")).toBeInTheDocument();
    // 開始/終了直上のテキスト表示は無い（テキストノードとしては存在しない）
    expect(screen.queryByText("重複しない名前")).not.toBeInTheDocument();
  });
});
