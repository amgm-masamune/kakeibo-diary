import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import { ActivityEditor } from "./activity-editor";

const pushMock = vi.fn();
const backMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    back: backMock,
  }),
}));

let testDb: KakeiboDB;

beforeEach(async () => {
  testDb = await setupTestDb();
  if (!globalThis.crypto?.randomUUID) {
    (globalThis as { crypto: Crypto }).crypto = {
      randomUUID: () => "test-uuid",
    } as Crypto;
  }
});

afterEach(async () => {
  await cleanupTestDb(testDb);
  pushMock.mockClear();
  backMock.mockClear();
});

describe("ActivityEditor integration", () => {
  it("タイトル入力後に保存するとDBに登録される", async () => {
    render(<ActivityEditor />);

    await userEvent.type(
      screen.getByPlaceholderText("例: 鎌倉駅前商店街を観光"),
      "テストアクティビティ"
    );
    await userEvent.click(screen.getByRole("button", { name: "保存" }));

    await waitFor(async () => {
      expect(await testDb.activities.count()).toBe(1);
    });

    const saved = await testDb.activities.toArray();
    expect(saved[0]?.title).toBe("テストアクティビティ");
    expect(pushMock).toHaveBeenCalledWith("/");
  });
});
