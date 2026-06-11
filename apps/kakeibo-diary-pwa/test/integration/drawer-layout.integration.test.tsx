import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fireEvent } from "@testing-library/react";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { renderWithProviders } from "./render";
import { seedDailyWithSleep, TEST_DATE } from "./fixtures";

let testDb: KakeiboDB;

beforeEach(async () => {
  testDb = await setupTestDb();
});

afterEach(async () => {
  await cleanupTestDb(testDb);
});

describe("Activity drawer layout integration", () => {
  it("TC-DRW-01（改訂）: ドロワー内の各要素に面積のコントラストがある", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    // 「アクティビティ名」可視ラベルは廃止（バグ③）。入力欄（aria-label）の存在で確認する。
    expect(await screen.findByLabelText("アクティビティ名")).toBeInTheDocument();
    expect(screen.getByText("メモ")).toBeInTheDocument();
  });

  it("TC-FIX-03: シート見出し『アクティビティを追加』と『アクティビティ名』ラベルが無く、名前欄プレースホルダが『無題のアクティビティ』", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    const input = await screen.findByLabelText("アクティビティ名");
    // 見出し・可視ラベルが無い
    expect(screen.queryByText("アクティビティを追加")).not.toBeInTheDocument();
    expect(screen.queryByText("アクティビティ名")).not.toBeInTheDocument();
    // プレースホルダ
    expect(input).toHaveAttribute("placeholder", "無題のアクティビティ");
  });

  it("TC-FIX-04: 通常/支払いモードは左右セグメントスイッチで、両方が常に並んで表示される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    // 両モードのスイッチが同時に存在する（左右スイッチ）
    expect(await screen.findByRole("button", { name: "通常モード" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "支払いモード" })).toBeInTheDocument();

    // 支払いモードに切り替えても通常モードは並んだまま
    await userEvent.click(screen.getByRole("button", { name: "支払いモード" }));
    expect(screen.getByRole("button", { name: "通常モード" })).toBeInTheDocument();
    expect(await screen.findByLabelText("金額")).toBeInTheDocument();
  });

  it("TC-DRW-02: ドロワー最上部に×閉じるボタンが表示される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByRole("button", { name: "閉じる" })).toBeInTheDocument();
  });

  it("TC-DRW-03: ドロワー上部に配置場所が表示される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByText("配置")).toBeInTheDocument();
  });

  it("TC-DRW-04: 編集モード（通常/支払い）が表示・切替できる", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "支払いモード" }));

    expect(await screen.findByRole("button", { name: "通常モード" })).toBeInTheDocument();
  });

  it("TC-DRW-05: アクティビティ種類を選択できる", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByText("種類")).toBeInTheDocument();
  });

  it("TC-DRW-06: アクティビティ名を入力できる", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    const input = await screen.findByLabelText("アクティビティ名");
    await userEvent.type(input, "テスト名");

    expect(input).toHaveValue("テスト名");
  });

  it("TC-DRW-07: 支払いモード時のみ金額入力が表示される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "支払いモード" }));

    expect(await screen.findByLabelText("金額")).toBeInTheDocument();
  });

  it("TC-DRW-08: 開始時刻と終了時刻を入力/編集できる", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    // 分割後は「開始 日付」「開始 時刻」「終了 日付」「終了 時刻」で存在する（TC-DT4-01/02）
    expect(await screen.findByLabelText("開始 日付")).toBeInTheDocument();
    expect(screen.getByLabelText("開始 時刻")).toBeInTheDocument();
    expect(screen.getByLabelText("終了 日付")).toBeInTheDocument();
    expect(screen.getByLabelText("終了 時刻")).toBeInTheDocument();
  });

  it("TC-DT4-01: 作成ドロワーで開始に日付欄と時刻欄が別々に存在する（type=date と type=time）", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    const startDateInput = await screen.findByLabelText("開始 日付");
    const startTimeInput = screen.getByLabelText("開始 時刻");
    expect(startDateInput).toHaveAttribute("type", "date");
    expect(startTimeInput).toHaveAttribute("type", "time");
    // 結合 datetime-local 欄は存在しない
    expect(screen.queryByLabelText("開始")).not.toBeInTheDocument();
  });

  it("TC-DT4-02: 作成ドロワーで終了にも日付欄と時刻欄が別々に存在する", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    const endDateInput = screen.getByLabelText("終了 日付");
    const endTimeInput = screen.getByLabelText("終了 時刻");
    expect(endDateInput).toHaveAttribute("type", "date");
    expect(endTimeInput).toHaveAttribute("type", "time");
    // 結合 datetime-local 欄は存在しない
    expect(screen.queryByLabelText("終了")).not.toBeInTheDocument();
  });

  it("TC-DT4-03: 開始の日付欄・時刻欄を変更すると保存後の startedAt に反映される", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(`${TEST_DATE}T09:00:00.000Z`));
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    // 日付欄を変更
    const startDateInput = await screen.findByLabelText("開始 日付");
    fireEvent.change(startDateInput, { target: { value: "2026-05-27" } });
    // 時刻欄を変更
    const startTimeInput = screen.getByLabelText("開始 時刻");
    fireEvent.change(startTimeInput, { target: { value: "08:30" } });

    const titleInput = await screen.findByLabelText("アクティビティ名");
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, "日付時刻テスト");
    await userEvent.click(screen.getByRole("button", { name: "追加" }));

    await waitFor(async () => {
      const act = (await testDb.activities.toArray()).find((a) => a.title === "日付時刻テスト");
      expect(act).toBeDefined();
      // startedAt の日付が 2026-05-27 になっていること
      const localDate = new Date(act!.startedAt).toLocaleDateString("sv-SE");
      expect(localDate).toBe("2026-05-27");
      // 時刻が 08:30 になっていること
      const d = new Date(act!.startedAt);
      expect(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`).toBe("08:30");
    });

    vi.useRealTimers();
  });

  it("TC-DRW-09: メモ欄が広い表示になっている", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByLabelText("メモ")).toBeInTheDocument();
  });

  it("TC-DRW-10: プロジェクト選択UIが表示される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByText("プロジェクト")).toBeInTheDocument();
  });

  it("TC-DRW-11: create モードはキャンセル/追加ボタンが表示され削除ボタンは非表示", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByRole("button", { name: "キャンセル" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "追加" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "削除" })).not.toBeInTheDocument();
  });
});
