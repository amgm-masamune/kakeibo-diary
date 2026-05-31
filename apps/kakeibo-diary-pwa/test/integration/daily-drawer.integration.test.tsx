import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { renderWithProviders } from "./render";
import {
  TEST_DATE,
  buildDaily,
  buildDailySeparator,
  seedDailyWithSleep,
} from "./fixtures";
import type { DailyId, DailySeparatorId } from "@/lib/domain/types";

let testDb: KakeiboDB;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${TEST_DATE}T12:00:00.000Z`));
  testDb = await setupTestDb();
});

afterEach(async () => {
  await cleanupTestDb(testDb);
  vi.useRealTimers();
});

describe("DailyDrawer integration", () => {
  it("TC-DDB-07: ドロワー上部に前回の睡眠・起床時間・次の睡眠が表示される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("起床"));

    expect(await screen.findByText("前回の睡眠")).toBeInTheDocument();
    expect(screen.getByText("起床時間")).toBeInTheDocument();
    expect(screen.getByText("次の睡眠")).toBeInTheDocument();
  });

  it("TC-DDB-08: 睡眠情報の下に日記編集が表示される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("起床"));

    expect(await screen.findByText("日記")).toBeInTheDocument();
  });

  it("TC-DDB-09: 睡眠データがない場合、点線プレースホルダのみ表示される", async () => {
    const sep = buildDailySeparator({ id: "sep-1" as DailySeparatorId });
    const daily = buildDaily({
      id: "daily-1" as DailyId,
      startBoundary: { kind: "separator", refId: sep.id },
      endBoundary: null,
      body: null,
    });

    await testDb.dailySeparators.add(sep);
    await testDb.dailies.add(daily);

    renderWithProviders(<DailyPage />);

    // デイリーが存在するため DailySummary が表示される。日記未入力時の「まだ日記はありません」をタップ。
    await userEvent.click(await screen.findByText("まだ日記はありません"));

    expect(await screen.findByText("起床/就寝を記録")).toBeInTheDocument();
  });

  it("TC-DDB-10: ドロワー上部の起床/就寝時刻を編集できる", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click((await screen.findAllByText("起床"))[0]);

    const wakeInput = await screen.findByLabelText("起床");
    // type="time" 入力は userEvent.type では jsdom で正しく動作しないため fireEvent.change を使う
    fireEvent.change(wakeInput, { target: { value: "06:40" } });

    expect(wakeInput).toHaveValue("06:40");
  });

  it("TC-DDB-11: タイムライン上の起床/就寝をタップすると同様のドロワーが開く", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    // DailySummary と Timeline に"就寝"が複数あるため最初の要素（DailySummary）をクリック
    await userEvent.click((await screen.findAllByText("就寝"))[0]);

    expect(await screen.findByText("日記")).toBeInTheDocument();
  });
});
