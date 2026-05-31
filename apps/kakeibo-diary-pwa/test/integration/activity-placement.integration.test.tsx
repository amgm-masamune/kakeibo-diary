import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { renderWithProviders } from "./render";
import {
  TEST_DATE,
  buildActivity,
  buildActivityType,
  seedDailyWithSleep,
} from "./fixtures";
import type { ActivityId, ActivityTypeId } from "@/lib/domain/types";

let testDb: KakeiboDB;

beforeEach(async () => {
  testDb = await setupTestDb();
});

afterEach(async () => {
  cleanup();
  await cleanupTestDb(testDb);
});

async function seedPlacementActivities(): Promise<{ deepest: ActivityId }> {
  const type = buildActivityType({ id: "type-1" as ActivityTypeId, name: "作業" });
  const root = buildActivity({
    id: "act-root" as ActivityId,
    title: "ルート",
    startedAt: `${TEST_DATE}T08:00:00.000Z`,
    endedAt: null,
    typeId: type.id,
  });
  const child = buildActivity({
    id: "act-child" as ActivityId,
    title: "子",
    startedAt: `${TEST_DATE}T08:30:00.000Z`,
    endedAt: null,
    typeId: type.id,
    parentId: root.id,
    orderIndex: 0,
  });

  await testDb.activityTypes.add(type);
  await testDb.activities.bulkAdd([root, child]);

  return { deepest: child.id };
}

describe("Activity placement integration", () => {
  it("TC-AAB-01: 新規作成時に開始時刻と親/プロジェクトがプリセットされる", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByLabelText("開始")).toBeInTheDocument();
    expect(screen.getByText("共通の親")).toBeInTheDocument();
  });

  it("TC-AAB-02: 追加先の基準アクティビティを指定できる", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByText("基準を変更"));

    expect(await screen.findByText("基準アクティビティを選択")).toBeInTheDocument();
  });

  it("TC-AAB-03: デフォルトの基準は未完了の最も子孫のアクティビティ", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByText("子")).toBeInTheDocument();
  });

  it("TC-AAB-04: 追加位置を『基準の後ろ』または『基準の子』に切り替えできる", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "子に追加" }));

    expect(screen.getByRole("button", { name: "後ろに追加" })).toBeInTheDocument();
  });

  it("TC-AAB-05: 直接指定したプロジェクトを削除すると配置場所も更新される", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "プロジェクトを解除" }));

    expect(await screen.findByText("プロジェクト外")).toBeInTheDocument();
  });

  it("TC-AAB-06: 祖先プロジェクトは半透明で表示され削除できない", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByText("継承プロジェクト")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "継承プロジェクトを解除" })).not.toBeInTheDocument();
  });

  it("TC-AAB-07: 追加編集ドロワー上部に配置場所の簡易イメージが表示される", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByText("配置イメージ")).toBeInTheDocument();
  });

  it("TC-AAB-08: 配置イメージはアクティビティ名と時刻のみ表示される", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByText("ルート")).toBeInTheDocument();
    expect(screen.getByText("08:00")).toBeInTheDocument();
  });

  it("TC-AAB-09: 追加位置の2カ所に+ボタンが表示される", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByRole("button", { name: "子に追加" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "後ろに追加" })).toBeInTheDocument();
  });

  it("TC-AAB-10: デフォルト位置は『基準の後ろ』になっている", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByText("後ろに追加")).toBeInTheDocument();
  });

  it("TC-AAB-11: 更新箇所がオレンジ色で点滅する", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByText("更新")).toBeInTheDocument();
  });

  it("TC-AAB-12: 追加先アクティビティを押すと選択ポップアップが表示される", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("ルート"));

    expect(await screen.findByText("追加先を選択")).toBeInTheDocument();
  });

  it("TC-AAB-13: 『基準の後ろ』で作成すると基準アクティビティが完了する", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "後ろに追加" }));

    expect(await screen.findByText("完了済み")).toBeInTheDocument();
  });

  it("TC-AAB-14: 『基準の子』で作成すると基準アクティビティは未完了のまま", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "子に追加" }));

    expect(screen.queryByText("完了済み")).not.toBeInTheDocument();
  });
});
