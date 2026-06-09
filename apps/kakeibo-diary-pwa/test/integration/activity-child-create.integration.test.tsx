/**
 * 新規⑨: アクティビティ編集ドロワーから子アクティビティを作成する機能を検証する。
 *
 * 子のデフォルト開始時刻は「リアルタイム記録か／過去の記録の追加か」で決まる:
 * - TC-CHC-01: 編集ドロワーに「子アクティビティを作成」ボタンが表示される。
 * - TC-CHC-02: 進行中の親から子を作成すると、子の開始時刻が現在時刻になる（リアルタイム記録）。
 * - TC-CHC-03: 完了済みで子が無い親から子を作成すると、子の開始時刻が親の開始時刻になる（過去の記録）。
 * - TC-CHC-04: 完了済みで既存の子がある親から子を作成すると、子の開始時刻が最後の子の終了時刻になる。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { screen, waitFor, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { renderWithProviders } from "./render";
import {
  TEST_DATE,
  buildActivity,
  buildActivityType,
  buildSeparator,
  buildDaily,
} from "./fixtures";
import type { ActivityId, ActivityTypeId, DailyId, SeparatorId } from "@/lib/domain/types";

/** 偽の現在時刻（リアルタイム記録の検証で使う）。 */
const NOW = `${TEST_DATE}T12:00:00.000Z`;

let testDb: KakeiboDB;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(NOW));
  testDb = await setupTestDb();
});

afterEach(async () => {
  cleanup();
  await cleanupTestDb(testDb);
  vi.useRealTimers();
});

/** 進行中のデイリーと作業タイプをシードして typeId を返す。 */
async function seedDaily(): Promise<ActivityTypeId> {
  const type = buildActivityType({ id: "type-work" as ActivityTypeId, name: "作業" });
  const sep = buildSeparator({ id: "sep-1" as SeparatorId, at: `${TEST_DATE}T06:00:00.000Z` });
  const daily = buildDaily({
    id: "daily-1" as DailyId,
    startSeparatorId: sep.id,
    endSeparatorId: null,
    displayStartDate: TEST_DATE,
    displayEndDate: TEST_DATE,
    body: "テストデイリー",
  });
  await testDb.activityTypes.add(type);
  await testDb.separators.add(sep);
  await testDb.dailies.add(daily);
  return type.id;
}

/** 親アクティビティの編集ドロワーを開き、「子アクティビティを作成」して保存する。 */
async function createChildFromEdit(parentTitle: string, childTitle: string): Promise<void> {
  // 親アクティビティのカード（見出しテキスト）をタップして編集ドロワーを開く
  await userEvent.click(await screen.findByText(parentTitle));
  // 編集ドロワー内の「子アクティビティを作成」ボタンをタップ → 作成ドロワーに切り替わる
  await userEvent.click(await screen.findByRole("button", { name: "子アクティビティを作成" }));
  // 作成ドロワーでタイトルを入力して保存
  const titleInput = await screen.findByLabelText("アクティビティ名");
  await userEvent.clear(titleInput);
  await userEvent.type(titleInput, childTitle);
  await userEvent.click(screen.getByRole("button", { name: "追加" }));
}

describe("新規⑨: 編集ドロワーから子アクティビティを作成", () => {
  it("TC-CHC-01: 編集ドロワーに「子アクティビティを作成」ボタンが表示される", async () => {
    const typeId = await seedDaily();
    await testDb.activities.add(
      buildActivity({
        id: "act-parent" as ActivityId,
        title: "親",
        typeId,
        startedAt: `${TEST_DATE}T08:00:00.000Z`,
        endedAt: null,
      }),
    );

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("親"));

    expect(
      await screen.findByRole("button", { name: "子アクティビティを作成" }),
    ).toBeInTheDocument();
  });

  it("TC-CHC-02: 進行中の親から子を作成すると、子の開始時刻が現在時刻になる", async () => {
    const typeId = await seedDaily();
    const parent = buildActivity({
      id: "act-parent" as ActivityId,
      title: "親",
      typeId,
      startedAt: `${TEST_DATE}T08:00:00.000Z`,
      endedAt: null, // 進行中 = リアルタイム記録
    });
    await testDb.activities.add(parent);

    renderWithProviders(<DailyPage />);

    await createChildFromEdit("親", "子1");

    await waitFor(async () => {
      const child = (await testDb.activities.toArray()).find((a) => a.title === "子1");
      expect(child).toBeDefined();
      expect(child?.parentId).toBe(parent.id);
      expect(child?.startedAt).toBe(NOW);
    });
  });

  it("TC-CHC-03: 完了済みで子が無い親から子を作成すると、子の開始時刻が親の開始時刻になる", async () => {
    const typeId = await seedDaily();
    const parent = buildActivity({
      id: "act-parent" as ActivityId,
      title: "親",
      typeId,
      startedAt: `${TEST_DATE}T08:00:00.000Z`,
      endedAt: `${TEST_DATE}T08:45:00.000Z`, // 完了済み = 過去の記録の追加
    });
    await testDb.activities.add(parent);

    renderWithProviders(<DailyPage />);

    await createChildFromEdit("親", "子1");

    await waitFor(async () => {
      const child = (await testDb.activities.toArray()).find((a) => a.title === "子1");
      expect(child).toBeDefined();
      expect(child?.parentId).toBe(parent.id);
      expect(child?.startedAt).toBe(`${TEST_DATE}T08:00:00.000Z`);
    });
  });

  it("TC-CHC-04: 完了済みで既存の子がある親から子を作成すると、子の開始時刻が最後の子の終了時刻になる", async () => {
    const typeId = await seedDaily();
    const parent = buildActivity({
      id: "act-parent" as ActivityId,
      title: "親",
      typeId,
      startedAt: `${TEST_DATE}T08:00:00.000Z`,
      endedAt: `${TEST_DATE}T10:00:00.000Z`,
    });
    const childA = buildActivity({
      id: "act-child-a" as ActivityId,
      title: "子A",
      typeId,
      parentId: parent.id,
      orderIndex: 0,
      startedAt: `${TEST_DATE}T08:00:00.000Z`,
      endedAt: `${TEST_DATE}T08:30:00.000Z`,
    });
    const childB = buildActivity({
      id: "act-child-b" as ActivityId,
      title: "子B",
      typeId,
      parentId: parent.id,
      orderIndex: 1,
      startedAt: `${TEST_DATE}T08:30:00.000Z`,
      endedAt: `${TEST_DATE}T09:00:00.000Z`, // 最後の子の終了時刻
    });
    await testDb.activities.bulkAdd([parent, childA, childB]);

    renderWithProviders(<DailyPage />);

    await createChildFromEdit("親", "子C");

    await waitFor(async () => {
      const child = (await testDb.activities.toArray()).find((a) => a.title === "子C");
      expect(child).toBeDefined();
      expect(child?.parentId).toBe(parent.id);
      expect(child?.startedAt).toBe(`${TEST_DATE}T09:00:00.000Z`);
    });
  });
});
