/**
 * TC-FIX-06 / TC-FIX-07 / TC-FIX-07b:
 * バグ⑥ 子アクティビティの親紐づけ（parentId）が再保存で切れる問題の修正を検証する。
 *
 * - TC-FIX-06: 編集ドロワーで再保存しても parentId が保持され、親カードの中に表示される。
 * - TC-FIX-07: 編集ドロワーで親（基準）を指定して保存すると、指定した親の子になる。
 * - TC-FIX-07b: 編集ドロワーで親（基準）を解除して保存すると、ルートに戻る。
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

let testDb: KakeiboDB;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${TEST_DATE}T09:00:00.000Z`));
  testDb = await setupTestDb();
});

afterEach(async () => {
  cleanup();
  await cleanupTestDb(testDb);
  vi.useRealTimers();
});

/** 親・子アクティビティとデイリーをシードする。 */
async function seedParentChild(): Promise<{
  parentId: ActivityId;
  childId: ActivityId;
}> {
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

  const parent = buildActivity({
    id: "act-parent" as ActivityId,
    title: "親アクティビティ",
    startedAt: `${TEST_DATE}T08:00:00.000Z`,
    endedAt: null,
    typeId: type.id,
    parentId: null,
  });
  const child = buildActivity({
    id: "act-child" as ActivityId,
    title: "子アクティビティ",
    startedAt: `${TEST_DATE}T08:30:00.000Z`,
    endedAt: null,
    typeId: type.id,
    parentId: parent.id,
    orderIndex: 0,
  });

  await testDb.activityTypes.add(type);
  await testDb.separators.add(sep);
  await testDb.dailies.add(daily);
  await testDb.activities.bulkAdd([parent, child]);

  return { parentId: parent.id, childId: child.id };
}

/** ルートとして存在するアクティビティ（parentId=null）とデイリーをシードする。 */
async function seedRootActivity(): Promise<{
  rootId: ActivityId;
  parentCandidateId: ActivityId;
}> {
  const type = buildActivityType({ id: "type-work2" as ActivityTypeId, name: "作業2" });
  const sep = buildSeparator({ id: "sep-2" as SeparatorId, at: `${TEST_DATE}T06:00:00.000Z` });
  const daily = buildDaily({
    id: "daily-2" as DailyId,
    startSeparatorId: sep.id,
    endSeparatorId: null,
    displayStartDate: TEST_DATE,
    displayEndDate: TEST_DATE,
    body: "ルートテスト",
  });

  const parentCandidate = buildActivity({
    id: "act-parent-cand" as ActivityId,
    title: "親候補アクティビティ",
    startedAt: `${TEST_DATE}T07:00:00.000Z`,
    endedAt: null,
    typeId: type.id,
    parentId: null,
  });
  const root = buildActivity({
    id: "act-root-2" as ActivityId,
    title: "ルートアクティビティ",
    startedAt: `${TEST_DATE}T08:00:00.000Z`,
    endedAt: null,
    typeId: type.id,
    parentId: null,
  });

  await testDb.activityTypes.add(type);
  await testDb.separators.add(sep);
  await testDb.dailies.add(daily);
  await testDb.activities.bulkAdd([parentCandidate, root]);

  return { rootId: root.id, parentCandidateId: parentCandidate.id };
}

describe("バグ⑥: 子アクティビティの parentId 保持・編集", () => {
  it("TC-FIX-06: 子アクティビティを編集ドロワーで再保存しても parentId が保持され、親カードの中に表示される", async () => {
    const { childId, parentId } = await seedParentChild();

    renderWithProviders(<DailyPage />);

    // タイムラインが表示されるのを待つ
    await screen.findByText("親アクティビティ");

    // 子アクティビティが親カードの内側に表示されている（TC-NEW-03 相当）
    const parentCard = screen.getByText("親アクティビティ").closest('[role="button"]');
    expect(parentCard).not.toBeNull();
    expect(parentCard).toHaveTextContent("子アクティビティ");

    // 子アクティビティの編集ドロワーを開く
    const childCard = screen.getByText("子アクティビティ").closest('[role="button"]');
    expect(childCard).not.toBeNull();
    await userEvent.click(childCard!);

    // 保存ボタンをクリック（無変更でも保存）
    const saveButton = await screen.findByRole("button", { name: "保存" });
    await userEvent.click(saveButton);

    // DBで parentId が保持されていることを確認
    await waitFor(async () => {
      const updated = await testDb.activities.get(childId);
      expect(updated?.parentId).toBe(parentId);
    });

    // タイムライン上でも引き続き親カードの内側に表示される
    await waitFor(() => {
      const updatedParentCard = screen.getByText("親アクティビティ").closest('[role="button"]');
      expect(updatedParentCard).toHaveTextContent("子アクティビティ");
    });
  });

  it("TC-FIX-07: 編集ドロワーで親（基準）アクティビティを指定して保存すると、指定した親の子になる", async () => {
    const { rootId, parentCandidateId } = await seedRootActivity();

    renderWithProviders(<DailyPage />);

    // タイムラインが表示されるのを待つ
    await screen.findByText("ルートアクティビティ");

    // 最初はルートとして表示（「親候補アクティビティ」の外）
    const rootCard = screen.getByText("ルートアクティビティ").closest('[role="button"]');
    expect(rootCard).not.toBeNull();

    // ルートアクティビティの編集ドロワーを開く
    await userEvent.click(rootCard!);

    // 編集ドロワー内の「親を指定する」ボタンをクリックして親を指定する
    const anchorSelectButton = await screen.findByRole("button", { name: "親を指定する" });
    await userEvent.click(anchorSelectButton);

    // 「親候補アクティビティ」を親として選択する
    const parentOption = await screen.findByRole("button", { name: "親候補アクティビティ" });
    await userEvent.click(parentOption);

    // 保存ボタンをクリック
    const saveButton = await screen.findByRole("button", { name: "保存" });
    await userEvent.click(saveButton);

    // DBで parentId が指定した親の ID になっていることを確認
    await waitFor(async () => {
      const updated = await testDb.activities.get(rootId);
      expect(updated?.parentId).toBe(parentCandidateId);
    });
  });

  it("TC-FIX-07b: 編集ドロワーで親（基準）を解除して保存すると、ルートに戻り parentId が null になる", async () => {
    const { childId } = await seedParentChild();

    renderWithProviders(<DailyPage />);

    // タイムラインが表示されるのを待つ
    await screen.findByText("親アクティビティ");

    // 子アクティビティの編集ドロワーを開く
    const childCard = screen.getByText("子アクティビティ").closest('[role="button"]');
    expect(childCard).not.toBeNull();
    await userEvent.click(childCard!);

    // 親（基準）を解除するボタンをクリック
    const clearParentButton = await screen.findByRole("button", { name: /親を解除|解除|ルートに戻す/i });
    await userEvent.click(clearParentButton);

    // 保存ボタンをクリック
    const saveButton = await screen.findByRole("button", { name: "保存" });
    await userEvent.click(saveButton);

    // DBで parentId が null になっていることを確認
    await waitFor(async () => {
      const updated = await testDb.activities.get(childId);
      expect(updated?.parentId).toBeNull();
    });
  });
});
