/**
 * 新規⑩: 過去の日付で新規アクティビティを作成するときのデフォルト開始時刻を検証する。
 *
 * - TC-CDF-01: 過去の日付を見ているとき、デフォルト開始時刻が見ているデイリーの開始時刻になる。
 * - TC-CDF-02: 今日を見ているときは、従来どおりデフォルト開始時刻が現在時刻になる。
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { screen, waitFor, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { renderWithProviders } from "./render";
import { buildSeparator, buildDaily } from "./fixtures";
import { focusedDateAtom } from "@/state/ui";
import type { DailyId, SeparatorId } from "@/lib/domain/types";

const TODAY = "2026-05-30";
const PAST = "2026-05-28";
const NOW = `${TODAY}T09:00:00.000Z`;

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

/** 過去の日付（PAST）の完了済みデイリーをシードして、その開始時刻を返す。 */
async function seedPastDaily(): Promise<string> {
  const startedAt = `${PAST}T06:30:00.000Z`;
  const startSep = buildSeparator({ id: "sep-past-start" as SeparatorId, at: startedAt });
  const endSep = buildSeparator({ id: "sep-past-end" as SeparatorId, at: `${PAST}T22:00:00.000Z` });
  const daily = buildDaily({
    id: "daily-past" as DailyId,
    startSeparatorId: startSep.id,
    endSeparatorId: endSep.id,
    displayStartDate: PAST,
    displayEndDate: PAST,
    body: "過去のデイリー",
  });
  await testDb.separators.bulkAdd([startSep, endSep]);
  await testDb.dailies.add(daily);
  return startedAt;
}

/** FAB「記録を追加」で作成ドロワーを開き、タイトルを入力して保存する。 */
async function createViaFab(title: string): Promise<void> {
  await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
  const titleInput = await screen.findByLabelText("アクティビティ名");
  await userEvent.clear(titleInput);
  await userEvent.type(titleInput, title);
  await userEvent.click(screen.getByRole("button", { name: "追加" }));
}

describe("新規⑩: 過去日のデフォルト開始時刻", () => {
  it("TC-CDF-01: 過去の日付を見ているとき、デフォルト開始時刻が見ているデイリーの開始時刻になる", async () => {
    const dailyStartedAt = await seedPastDaily();

    renderWithProviders(<DailyPage />, {
      initialValues: [[focusedDateAtom as never, PAST]],
    });

    await createViaFab("過去の記録");

    await waitFor(async () => {
      const act = (await testDb.activities.toArray()).find((a) => a.title === "過去の記録");
      expect(act).toBeDefined();
      expect(act?.startedAt).toBe(dailyStartedAt);
    });
  });

  it("TC-CDF-02: 今日を見ているときは、デフォルト開始時刻が現在時刻になる", async () => {
    // focusedDate のデフォルトは todayYmd() = TODAY（過去日ではない）
    renderWithProviders(<DailyPage />);

    await createViaFab("今日の記録");

    await waitFor(async () => {
      const act = (await testDb.activities.toArray()).find((a) => a.title === "今日の記録");
      expect(act).toBeDefined();
      expect(act?.startedAt).toBe(NOW);
    });
  });
});

describe("新規⑫: 過去日（デイリー無し）の作成ドロワーの開始日付欄の既定値", () => {
  it("TC-DT4-09: 過去日（デイリー無し）で作成ドロワーを開くと、開始の日付欄の既定値が focusedDate になる", async () => {
    // デイリーを作成しない（過去日・デイリー無し）
    renderWithProviders(<DailyPage />, {
      initialValues: [[focusedDateAtom as never, PAST]],
    });

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    // 開始の日付欄の既定値が PAST（focusedDate）であること
    const startDateInput = await screen.findByLabelText("開始 日付");
    expect(startDateInput).toHaveValue(PAST);
    // 今日の日付（TODAY）ではないこと
    expect(startDateInput).not.toHaveValue(TODAY);
  });
});
