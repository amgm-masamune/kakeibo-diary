import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { focusedDateAtom } from "@/state/ui";
import { renderWithProviders } from "./render";
import { buildActivity, buildActivityType, buildDaily, buildSeparator } from "./fixtures";
import type { ActivityId, ActivityTypeId, Daily, DailyId, SeparatorId } from "@/lib/domain/types";

// 設計で追加予定の表示日付範囲フィールド（本番 types 未変更のためテスト側で参照する）。
type DailyWithDisplay = Daily & { displayStartDate?: string; displayEndDate?: string };

const SLEEP_TYPE_ID = "type-sleep" as ActivityTypeId;

let testDb: KakeiboDB;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  testDb = await setupTestDb();
});

afterEach(async () => {
  await cleanupTestDb(testDb);
  vi.useRealTimers();
});

describe("デイリーの表示日付 integration", () => {
  it("TC-DLY-01（改訂）: 明示的な『1日を始める』は見ているカレンダー日付にデイリーを作る（21時以降でも翌日にしない）", async () => {
    // ローカル 2026-05-28 21:30（21時以降）。見ているカレンダー日付＝当日（2026-05-28）。
    // 「1日を始める」は明示操作なので 21時ルールを適用せず、見ている日に作る（バグ①）。
    vi.setSystemTime(new Date(2026, 4, 28, 21, 30, 0));
    await testDb.activityTypes.add(
      buildActivityType({ id: SLEEP_TYPE_ID, name: "就寝", isSleep: true }),
    );

    renderWithProviders(<DailyPage />);

    // 睡眠履歴が0件かつ睡眠タイプあり → ダイアログなしで自動作成
    await userEvent.click(await screen.findByRole("button", { name: "1日を始める（起床）" }));

    await waitFor(async () => {
      const dailies = (await testDb.dailies.toArray()) as DailyWithDisplay[];
      expect(dailies).toHaveLength(1);
      expect(dailies[0].displayStartDate).toBe("2026-05-28");
    });
  });

  it("TC-DLY-02: 表示日付範囲内の各日付でダッシュボードに同じデイリーが表示される", async () => {
    vi.setSystemTime(new Date(2026, 4, 28, 12, 0, 0));

    const sleepType = buildActivityType({ id: SLEEP_TYPE_ID, name: "就寝", isSleep: true });
    const sleep = buildActivity({
      id: "sleep-1" as ActivityId,
      typeId: sleepType.id,
      startedAt: "2026-05-27T21:00:00.000Z",
      endedAt: "2026-05-28T06:00:00.000Z",
    });
    const sepRange = buildSeparator({ id: "sep-range" as SeparatorId, at: "2026-05-28T06:00:00.000Z", source: "wake" });
    const rangeDaily: DailyWithDisplay = {
      ...buildDaily({
        id: "daily-range" as DailyId,
        body: "範囲日記",
        startSeparatorId: sepRange.id,
      }),
      displayStartDate: "2026-05-28",
      displayEndDate: "2026-05-29",
    };
    // 対照デイリー（後日付）。範囲ロジックが無いと末尾フォールバックでこちらが出るため、
    // 「範囲日記」が出れば範囲判定が効いていることを保証できる。
    const otherSleep = buildActivity({
      id: "sleep-other" as ActivityId,
      typeId: sleepType.id,
      startedAt: "2026-05-31T06:00:00.000Z",
      endedAt: null,
    });
    const sepOther = buildSeparator({ id: "sep-other" as SeparatorId, at: "2026-05-31T06:00:00.000Z", source: "wake" });
    const otherDaily = buildDaily({
      id: "daily-other" as DailyId,
      body: "別の日記",
      startSeparatorId: sepOther.id,
    });

    await testDb.activityTypes.add(sleepType);
    await testDb.activities.bulkAdd([sleep, otherSleep]);
    await testDb.separators.bulkAdd([sepRange, sepOther]);
    await testDb.dailies.bulkAdd([rangeDaily as Daily, otherDaily]);

    // 範囲の末日（開始日ではない 2026-05-29）を表示
    renderWithProviders(<DailyPage />, {
      initialValues: [[focusedDateAtom as never, "2026-05-29"]],
    });

    expect(await screen.findByText("範囲日記")).toBeInTheDocument();
  });
});
