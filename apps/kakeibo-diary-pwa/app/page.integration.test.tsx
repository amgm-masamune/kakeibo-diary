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

    // シート見出し「アクティビティを追加」は廃止（バグ③）。
    // 開く前は作成ドロワーの名前入力欄が DOM に無いことで「閉じている」を確認する。
    expect(screen.queryByLabelText("アクティビティ名")).not.toBeInTheDocument();

    // FAB（記録を追加）をクリックすると作成ドロワーが開き、名前入力欄が表示される。
    await userEvent.click(screen.getByRole("button", { name: "記録を追加" }));
    expect(await screen.findByLabelText("アクティビティ名")).toBeInTheDocument();
  });
});
