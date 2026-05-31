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

describe("Timeline footer integration", () => {
  it("TC-TLB-01: タイムライン最下部にアクティビティのプリセット追加エリアが表示される", async () => {
    await seedDailyWithSleep(testDb);
    const type = buildActivityType({ id: "type-1" as ActivityTypeId, name: "移動" });
    const activity = buildActivity({ id: "act-1" as ActivityId, typeId: type.id });

    await testDb.activityTypes.add(type);
    await testDb.activities.add(activity);

    renderWithProviders(<DailyPage />);

    expect(await screen.findByText("よく使う")).toBeInTheDocument();
    expect(screen.getByText("プリセット追加")).toBeInTheDocument();
  });

  it("TC-TLB-02: タイムライン最下部でプリセットを追加できる", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "プリセット追加" }));
    expect(await screen.findByText("プリセットを追加")).toBeInTheDocument();
  });

  it("TC-TLB-03: プリセットは3件程度表示され、横スワイプで切替できる", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    const presetButtons = await screen.findAllByRole("button", { name: /プリセット-/ });
    expect(presetButtons.length).toBeGreaterThanOrEqual(3);
  });

  it("TC-TLB-04: プリセットを押すと内容が反映された作成ドロワーが開く", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "プリセット-コーヒー" }));
    expect(await screen.findByDisplayValue("コーヒー")).toBeInTheDocument();
  });

  it("TC-TLB-05: タイムライン最下部に『1日を終える（就寝）』ボタンが表示される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    expect(
      await screen.findByRole("button", { name: "1日を終える（就寝）" }),
    ).toBeInTheDocument();
  });

  it("TC-TLB-06: 『1日を終える（就寝）』ボタンで就寝アクティビティ作成ダイアログが表示される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "1日を終える（就寝）" }));
    // 就寝種類固定で作成ドロワーが開く（名前に就寝が入る）
    expect(await screen.findByDisplayValue("就寝")).toBeInTheDocument();
  });

  it("TC-TLB-07: プラスボタンからは就寝/起床の作成ができない", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(screen.queryByText("就寝")).not.toBeInTheDocument();
    expect(screen.queryByText("起床")).not.toBeInTheDocument();
  });
});
