import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fireEvent } from "@testing-library/react";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { renderWithProviders } from "./render";
import { seedDailyWithSleep } from "./fixtures";
import { todayYmd } from "@/lib/formatters";

let testDb: KakeiboDB;

beforeEach(async () => {
  testDb = await setupTestDb();
});

afterEach(async () => {
  await cleanupTestDb(testDb);
});

describe("Payment integration", () => {
  it("TC-PAY-01: 種類が支払い関連のときのみ支払い専用UIが表示される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "支払いモード" }));

    expect(await screen.findByLabelText("金額")).toBeInTheDocument();
  });

  it("TC-PAY-02: 支払いアクティビティではデフォルトで1件目の支払いが追加される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "支払いモード" }));

    expect(await screen.findAllByLabelText("金額")).toHaveLength(1);
  });

  it("TC-PAY-03: +ボタンで2件目以降の支払いを追加できる", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "支払いモード" }));
    await userEvent.click(await screen.findByRole("button", { name: "支払いを追加" }));

    expect(await screen.findAllByLabelText("金額")).toHaveLength(2);
  });

  it("TC-PAY-04: 支払い入力項目に金額/支払い時刻（日付欄+時刻欄）/支払い方法/カテゴリ/メモがある", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "支払いモード" }));

    expect(await screen.findByLabelText("金額")).toBeInTheDocument();
    // 支払い時刻は日付欄＋時刻欄に分割（TC-DT4-05）
    expect(screen.getByLabelText("支払い時刻 日付")).toBeInTheDocument();
    expect(screen.getByLabelText("支払い時刻 時刻")).toBeInTheDocument();
    expect(screen.getByLabelText("支払い方法")).toBeInTheDocument();
    expect(screen.getByLabelText("カテゴリ")).toBeInTheDocument();
    expect(screen.getByLabelText("メモ")).toBeInTheDocument();
  });

  it("TC-PAY-05: 支払い時刻（日付欄）のデフォルトがアクティビティ開始時刻の日付（今日・ローカル）である", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "支払いモード" }));

    // todayYmd() はローカルタイムゾーンの今日の日付を返す（UTC offset 対応）
    const today = todayYmd();
    expect(await screen.findByLabelText("支払い時刻 日付")).toHaveValue(today);
  });

  it("TC-DT4-05: 支払いモードの支払い時刻が日付欄＋時刻欄に分かれ、保存後 paidAt が ISO 日時として保存される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "支払いモード" }));

    // 金額を入力（保存に必要）
    const amountInput = await screen.findByLabelText("金額");
    await userEvent.clear(amountInput);
    await userEvent.type(amountInput, "500");

    // 支払い時刻: 日付欄と時刻欄を設定
    const paidAtDate = screen.getByLabelText("支払い時刻 日付");
    const paidAtTime = screen.getByLabelText("支払い時刻 時刻");
    fireEvent.change(paidAtDate, { target: { value: "2026-05-28" } });
    fireEvent.change(paidAtTime, { target: { value: "14:30" } });

    const titleInput = screen.getByLabelText("アクティビティ名");
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, "支払いテスト");
    await userEvent.click(screen.getByRole("button", { name: "追加" }));

    await waitFor(async () => {
      const act = (await testDb.activities.toArray()).find((a) => a.title === "支払いテスト");
      expect(act).toBeDefined();
      expect(act!.payments).toHaveLength(1);
      // paidAt が ISO 日時（"T" を含む）として保存されること
      expect(act!.payments[0].paidAt).toContain("T");
      // 日付が 2026-05-28
      expect(act!.payments[0].paidAt.startsWith("2026-05-28")).toBe(true);
    });
  });

  it("TC-PAY-06: 支払いは複数指定できるが、意識しないと1つに見える", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "支払いモード" }));
    await userEvent.click(await screen.findByRole("button", { name: "支払いを追加" }));

    expect(await screen.findByText("他1件")).toBeInTheDocument();
  });
});
