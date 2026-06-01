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

  it("TC-PAY-04: 支払い入力項目に金額/支払い時刻/支払い方法/カテゴリ/メモがある", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "支払いモード" }));

    expect(await screen.findByLabelText("金額")).toBeInTheDocument();
    expect(screen.getByLabelText("支払い時刻")).toBeInTheDocument();
    expect(screen.getByLabelText("支払い方法")).toBeInTheDocument();
    expect(screen.getByLabelText("カテゴリ")).toBeInTheDocument();
    expect(screen.getByLabelText("メモ")).toBeInTheDocument();
  });

  it("TC-PAY-05: 支払い時刻のデフォルトがアクティビティ開始時刻（現在時刻）である", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "支払いモード" }));

    const today = new Date().toISOString().slice(0, 10);
    expect(await screen.findByLabelText("支払い時刻")).toHaveValue(today);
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
