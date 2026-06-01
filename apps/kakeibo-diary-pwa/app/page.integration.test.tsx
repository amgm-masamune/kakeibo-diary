import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "jotai";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "./page";

let testDb: KakeiboDB;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-05-27T12:00:00Z"));
  testDb = await setupTestDb();
});

afterEach(async () => {
  await cleanupTestDb(testDb);
  vi.useRealTimers();
});

describe("DailyPage integration", () => {
  it("記録がない日の空状態から作成シートを開ける", async () => {
    render(
      <Provider>
        <DailyPage />
      </Provider>
    );

    expect(await screen.findByText("この日の記録はまだありません")).toBeInTheDocument();

    const sheetTitle = screen.getByText("アクティビティを追加");
    expect(sheetTitle).not.toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "記録を追加" }));
    expect(sheetTitle).toBeVisible();
  });
});
