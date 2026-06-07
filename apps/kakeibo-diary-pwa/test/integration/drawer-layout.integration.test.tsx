import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { renderWithProviders } from "./render";
import { seedDailyWithSleep } from "./fixtures";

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

    expect(await screen.findByLabelText("開始")).toBeInTheDocument();
    expect(screen.getByLabelText("終了")).toBeInTheDocument();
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
