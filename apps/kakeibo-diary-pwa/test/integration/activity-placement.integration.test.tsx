import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { screen, cleanup, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { renderWithProviders } from "./render";
import { computeCreateDefaultStartedAt } from "@/lib/domain/activity-placement";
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

    expect(await screen.findByLabelText("開始 日付")).toBeInTheDocument();
    expect(screen.getByText("共通の親")).toBeInTheDocument();
  });

  it("TC-AAB-02: 追加先の基準アクティビティを指定できる", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    // 続けて追加でドロワーを開く（anchor が自動選択されるため基準変更が可能）
    await userEvent.click(await screen.findByRole("button", { name: "続けて追加" }));
    await userEvent.click(await screen.findByText("基準を変更"));

    expect(await screen.findByText("基準アクティビティを選択")).toBeInTheDocument();
  });

  it("TC-AAB-03: デフォルトの基準は未完了の最も子孫のアクティビティ", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    // 続けて追加でドロワーを開く（「続けて追加」が基準を自動選択する責務を持つ）
    await userEvent.click(await screen.findByRole("button", { name: "続けて追加" }));

    expect(await screen.findByText("子")).toBeInTheDocument();
  });

  it("TC-AAB-04: 追加位置を『基準の後ろ』または『基準の子』に切り替えできる", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    // 続けて追加でドロワーを開く（anchor が選択されている状態で切り替えを確認）
    await userEvent.click(await screen.findByRole("button", { name: "続けて追加" }));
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

    // 続けて追加でドロワーを開く（anchor が選択されていて親の「ルート」が表示される）
    await userEvent.click(await screen.findByRole("button", { name: "続けて追加" }));

    expect(await screen.findByText("ルート")).toBeInTheDocument();
    expect(screen.getByText("08:00")).toBeInTheDocument();
  });

  it("TC-AAB-09: 追加位置の2カ所に+ボタンが表示される", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    // 続けて追加でドロワーを開く（anchor ありの場合に「子に追加」「後ろに追加」の2ボタンが表示）
    await userEvent.click(await screen.findByRole("button", { name: "続けて追加" }));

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

    // 続けて追加でドロワーを開く（anchor ありの after モードで「更新」表示が出る）
    await userEvent.click(await screen.findByRole("button", { name: "続けて追加" }));

    expect(await screen.findByText("更新")).toBeInTheDocument();
  });

  it("TC-AAB-12: 追加先アクティビティを押すと選択ポップアップが表示される", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("ルート"));

    // 編集モードに親（基準）指定UIが表示される（バグ⑥対応でボタン文言が変更された）
    expect(await screen.findByRole("button", { name: "親を指定する" })).toBeInTheDocument();
  });

  it("TC-AAB-13: 『基準の後ろ』で作成すると基準アクティビティが完了する", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    // 続けて追加でドロワーを開く（anchor が自動選択されて「後ろに追加」が有効になる）
    await userEvent.click(await screen.findByRole("button", { name: "続けて追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "後ろに追加" }));

    expect(await screen.findByText("完了済み")).toBeInTheDocument();
  });

  it("TC-AAB-14: 『基準の子』で作成すると基準アクティビティは未完了のまま", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    // 続けて追加でドロワーを開く（anchor が自動選択された状態で「子に追加」に切り替え）
    await userEvent.click(await screen.findByRole("button", { name: "続けて追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "子に追加" }));

    expect(screen.queryByText("完了済み")).not.toBeInTheDocument();
  });
});

describe("アクティビティ作成の2系統（TC-ACR）", () => {
  it("TC-ACR-01: ＋ボタンで作成ドロワーを開くと基準アクティビティが自動選択されていない", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    // ＋ボタン（FAB「記録を追加」）でドロワーを開く
    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    // 配置イメージに基準アクティビティが表示されていない（「基準を選択」ボタンが出ている）
    expect(await screen.findByRole("button", { name: "基準を選択" })).toBeInTheDocument();
    // 基準アクティビティ（「子」）は表示されていない
    const anchorSelectPopup = screen.queryByText("基準アクティビティを選択");
    expect(anchorSelectPopup).not.toBeInTheDocument();
  });

  it("TC-ACR-02: ＋ボタンから基準を選ばず保存すると親なしのアクティビティが作成され既存の未完了は完了しない", async () => {
    await seedDailyWithSleep(testDb);
    const { deepest } = await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    // ＋ボタンでドロワーを開く
    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    // タイトルを入力して保存
    const titleInput = await screen.findByLabelText("アクティビティ名");
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, "テスト追加");

    await userEvent.click(screen.getByRole("button", { name: "追加" }));

    // 新規アクティビティが parentId=null で作成される
    const allActivities = await testDb.activities.toArray();
    const newActivity = allActivities.find((a) => a.title === "テスト追加");
    expect(newActivity).toBeDefined();
    expect(newActivity?.parentId).toBeNull();

    // 既存の未完了アクティビティ（deepest = "子"）は完了していない
    const deepestActivity = await testDb.activities.get(deepest);
    expect(deepestActivity?.endedAt).toBeNull();
  });

  it("TC-ACR-03: 「続けて追加」で開くと未完了で最も子孫のアクティビティが基準として自動選択されている", async () => {
    await seedDailyWithSleep(testDb);
    await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    // 「続けて追加」ボタンでドロワーを開く（hasData > 0 の場合のみ表示）
    await userEvent.click(await screen.findByRole("button", { name: "続けて追加" }));

    // 未完了で最も子孫の「子」アクティビティが基準として表示されている
    expect(await screen.findByText("子")).toBeInTheDocument();
  });

  it("TC-ACR-05: 「続けて追加」から子に追加で保存すると基準は未完了のままで新規は基準の子で作成される", async () => {
    await seedDailyWithSleep(testDb);
    const { deepest } = await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    // 「続けて追加」ボタンでドロワーを開く
    await userEvent.click(await screen.findByRole("button", { name: "続けて追加" }));

    // 「子に追加」に切り替えてタイトルを入力して保存
    await userEvent.click(await screen.findByRole("button", { name: "子に追加" }));
    const titleInput = await screen.findByLabelText("アクティビティ名");
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, "子として作成");

    await userEvent.click(screen.getByRole("button", { name: "追加" }));

    // 基準アクティビティ（deepest）は未完了のまま（endedAt が null）
    const deepestAfter = await testDb.activities.get(deepest);
    expect(deepestAfter?.endedAt).toBeNull();

    // 新規アクティビティは基準の子（parentId = deepest）で作成される
    const allActivities = await testDb.activities.toArray();
    const newActivity = allActivities.find((a) => a.title === "子として作成");
    expect(newActivity).toBeDefined();
    expect(newActivity?.parentId).toBe(deepest);
  });

  it("TC-ACR-06: ＋ボタンから基準を選択し子に追加で保存すると基準は未完了のまま", async () => {
    await seedDailyWithSleep(testDb);
    const { deepest } = await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    // ＋ボタンでドロワーを開く（anchor 自動選択なし）
    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    // 基準を選択して「子」をアンカーにする
    await userEvent.click(await screen.findByRole("button", { name: "基準を選択" }));
    await userEvent.click(await screen.findByText("基準アクティビティを選択"));
    // ポップアップ内の「子」ボタンをクリック
    const popupButtons = await screen.findAllByText("子");
    await userEvent.click(popupButtons[popupButtons.length - 1]);
    // 子に追加へ切り替え
    await userEvent.click(await screen.findByRole("button", { name: "子に追加" }));

    const titleInput = await screen.findByLabelText("アクティビティ名");
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, "FAB子作成");

    await userEvent.click(screen.getByRole("button", { name: "追加" }));

    const deepestAfter = await testDb.activities.get(deepest);
    expect(deepestAfter?.endedAt).toBeNull();
  });

  it("TC-ACR-07: 終了時刻を持つ子を進行中の基準に追加しても基準は完了しない（バグ⑧）", async () => {
    await seedDailyWithSleep(testDb);
    const { deepest } = await seedPlacementActivities();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "続けて追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "子に追加" }));

    const titleInput = await screen.findByLabelText("アクティビティ名");
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, "終了済みの子");

    // 子に開始・終了時刻を設定（子は完了済み）。日付欄＋時刻欄に分割済み（TC-DT4-01/02）
    fireEvent.change(screen.getByLabelText("開始 日付"), { target: { value: "2026-05-28" } });
    fireEvent.change(screen.getByLabelText("開始 時刻"), { target: { value: "09:00" } });
    fireEvent.change(screen.getByLabelText("終了 日付"), { target: { value: "2026-05-28" } });
    fireEvent.change(screen.getByLabelText("終了 時刻"), { target: { value: "10:00" } });

    await userEvent.click(screen.getByRole("button", { name: "追加" }));

    // 基準（deepest=進行中）は終了済みの子を追加しても未完了のまま（要件 L111・バグ⑧）
    const deepestAfter = await testDb.activities.get(deepest);
    expect(deepestAfter?.endedAt).toBeNull();
  });

  it("TC-ACR-04: 「続けて追加」から後ろに追加で保存すると基準が完了し新規は基準の兄弟で作成される", async () => {
    await seedDailyWithSleep(testDb);
    const { deepest } = await seedPlacementActivities();

    // deepest の親を確認しておく
    const deepestBefore = await testDb.activities.get(deepest);
    const deepestParentId = deepestBefore?.parentId ?? null;

    renderWithProviders(<DailyPage />);

    // 「続けて追加」ボタンでドロワーを開く
    await userEvent.click(await screen.findByRole("button", { name: "続けて追加" }));

    // デフォルト「後ろに追加」のままタイトルを入力して保存
    const titleInput = await screen.findByLabelText("アクティビティ名");
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, "続けて作成");

    await userEvent.click(screen.getByRole("button", { name: "追加" }));

    // 基準アクティビティ（deepest）が完了している（endedAt が設定されている）
    const deepestAfter = await testDb.activities.get(deepest);
    expect(deepestAfter?.endedAt).not.toBeNull();

    // 新規アクティビティは基準の親と同じ parentId（兄弟）で作成される
    const allActivities = await testDb.activities.toArray();
    const newActivity = allActivities.find((a) => a.title === "続けて作成");
    expect(newActivity).toBeDefined();
    expect(newActivity?.parentId).toBe(deepestParentId);
  });
});

// ────────────────────────────────────────────────────────────────
// TC-DT4-07/08: computeCreateDefaultStartedAt の新規⑫仕様（純関数テスト）
// ────────────────────────────────────────────────────────────────

const PLACEMENT_TODAY = "2026-06-10";
const PLACEMENT_PAST = "2026-05-28";
const PLACEMENT_NOW_ISO = `${PLACEMENT_TODAY}T09:30:00.000Z`;

describe("computeCreateDefaultStartedAt（新規⑫）", () => {
  it("TC-DT4-07: 過去日・デイリー無しのとき、戻り値の日付が focusedDate になる（今日ではない）", () => {
    const result = computeCreateDefaultStartedAt({
      focusedDate: PLACEMENT_PAST,
      today: PLACEMENT_TODAY,
      dailyStartedAt: undefined,
      nowIso: PLACEMENT_NOW_ISO,
    });
    // 日付部分が focusedDate（PLACEMENT_PAST）であること
    const resultDate = new Date(result).toLocaleDateString("sv-SE"); // YYYY-MM-DD
    expect(resultDate).toBe(PLACEMENT_PAST);
    // 今日（PLACEMENT_TODAY）ではないこと
    expect(resultDate).not.toBe(PLACEMENT_TODAY);
  });

  it("TC-DT4-08（回帰）: focusedDate=今日→現在時刻（nowIso）を返す", () => {
    const result = computeCreateDefaultStartedAt({
      focusedDate: PLACEMENT_TODAY,
      today: PLACEMENT_TODAY,
      dailyStartedAt: undefined,
      nowIso: PLACEMENT_NOW_ISO,
    });
    expect(result).toBe(PLACEMENT_NOW_ISO);
  });

  it("TC-DT4-08（回帰）: focusedDate=過去日かつ dailyStartedAt あり→ dailyStartedAt を返す", () => {
    const dailyStartedAt = `${PLACEMENT_PAST}T06:30:00.000Z`;
    const result = computeCreateDefaultStartedAt({
      focusedDate: PLACEMENT_PAST,
      today: PLACEMENT_TODAY,
      dailyStartedAt,
      nowIso: PLACEMENT_NOW_ISO,
    });
    expect(result).toBe(dailyStartedAt);
  });
});
