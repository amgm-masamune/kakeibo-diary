import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { screen, waitFor, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { renderWithProviders } from "./render";
import { buildActivity, buildActivityType } from "./fixtures";
import type { Activity, ActivityId, ActivityTypeId } from "@/lib/domain/types";

// 設計で追加予定の任意フィールド（本番 types 未変更のためテスト側で参照する）。
type ActivityWithEstimate = Activity & { startedAtEstimated?: boolean };

// ローカル時刻基準の「現在時刻」。21時ルールはローカル時刻で判定するため、
// タイムゾーンに依存しないよう年月日時分でローカル Date を構築する。
const NOW = new Date(2026, 4, 28, 9, 0, 0); // 2026-05-28 09:00（ローカル）
const SLEEP_TYPE_ID = "type-sleep" as ActivityTypeId;

/** NOW から h 時間前の ISO 文字列。 */
function hoursAgo(h: number): string {
  return new Date(NOW.getTime() - h * 3600 * 1000).toISOString();
}

/** 睡眠の種類をシードする（起床フローが睡眠を作成するために必要）。 */
async function seedSleepType(testDb: KakeiboDB): Promise<void> {
  await testDb.activityTypes.add(
    buildActivityType({ id: SLEEP_TYPE_ID, name: "就寝", isSleep: true }),
  );
}

let testDb: KakeiboDB;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  testDb = await setupTestDb();
});

afterEach(async () => {
  cleanup();
  await cleanupTestDb(testDb);
  vi.useRealTimers();
});

describe("『1日を始める（起床）』フロー integration", () => {
  it("TC-DAC-01: その日付のデイリーが無いとき『1日を始める（起床）』ボタンが表示される", async () => {
    await seedSleepType(testDb);

    renderWithProviders(<DailyPage />);

    expect(
      await screen.findByRole("button", { name: "1日を始める（起床）" }),
    ).toBeInTheDocument();
  });

  it("TC-DAC-02: 睡眠なし（初回）のとき、タップするとダイアログなしでデイリーが作成されデイリードロワーが開く", async () => {
    await seedSleepType(testDb);
    // 睡眠アクティビティを一切シードしない

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "1日を始める（起床）" }));
    // ダイアログなしで直接デイリードロワーが開く
    expect(await screen.findByText("日記")).toBeInTheDocument();
    await waitFor(async () => {
      const dailies = await testDb.dailies.toArray();
      expect(dailies).toHaveLength(1);
      expect(dailies[0].startBoundary.kind).toBe("wake");
    });
  });

  it("TC-DAC-03: その日付のデイリーが既にある場合、ボタンは表示されない", async () => {
    await seedSleepType(testDb);
    const sleep = buildActivity({
      id: "sleep-start" as ActivityId,
      typeId: SLEEP_TYPE_ID,
      startedAt: hoursAgo(3),
      endedAt: hoursAgo(2),
    });
    await testDb.activities.add(sleep);
    await testDb.dailies.add({
      id: "daily-1",
      body: null,
      tagIds: [],
      startBoundary: { kind: "wake", refId: sleep.id },
      endBoundary: null,
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
    } as never);

    renderWithProviders(<DailyPage />);

    // 描画が落ち着くまで待つ
    await waitFor(() => expect(screen.queryByText("この日の記録はまだありません")).not.toBeInTheDocument());
    expect(
      screen.queryByRole("button", { name: "1日を始める（起床）" }),
    ).not.toBeInTheDocument();
  });

  it("TC-DAC-04: 最新の睡眠が未完了のとき『前回の就寝から起床します』の確認が表示される", async () => {
    await seedSleepType(testDb);
    // 最後の就寝（24時間以内・未完了）
    await testDb.activities.add(
      buildActivity({
        id: "sleep-prev" as ActivityId,
        typeId: SLEEP_TYPE_ID,
        startedAt: hoursAgo(2),
        endedAt: null,
      }),
    );

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "1日を始める（起床）" }));

    expect(await screen.findByText(/から起床します/)).toBeInTheDocument();
    // 24時間以内なので「別の就寝から起床」は表示しない（L37）
    expect(screen.queryByRole("button", { name: "別の就寝から起床" })).not.toBeInTheDocument();
  });

  it("TC-DAC-05: 『はい』で最後の就寝が起床完了し、その睡眠を開始境界とするデイリーが作成される", async () => {
    await seedSleepType(testDb);
    await testDb.activities.add(
      buildActivity({
        id: "sleep-prev" as ActivityId,
        typeId: SLEEP_TYPE_ID,
        startedAt: hoursAgo(2),
        endedAt: null,
      }),
    );

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "1日を始める（起床）" }));
    await userEvent.click(await screen.findByRole("button", { name: "はい" }));

    await waitFor(async () => {
      const sleep = await testDb.activities.get("sleep-prev" as ActivityId);
      expect(sleep?.endedAt).not.toBeNull();
      const dailies = await testDb.dailies.toArray();
      expect(
        dailies.some(
          (d) => d.startBoundary.kind === "wake" && d.startBoundary.refId === "sleep-prev",
        ),
      ).toBe(true);
    });
  });

  it("TC-DAC-06: 最後の就寝から24時間超のとき『別の就寝から起床』が表示され、選ぶと新規睡眠で起床する", async () => {
    await seedSleepType(testDb);
    await testDb.activities.add(
      buildActivity({
        id: "sleep-old" as ActivityId,
        typeId: SLEEP_TYPE_ID,
        startedAt: hoursAgo(30),
        endedAt: null,
      }),
    );

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "1日を始める（起床）" }));
    await userEvent.click(await screen.findByRole("button", { name: "別の就寝から起床" }));

    await waitFor(async () => {
      const sleeps = (await testDb.activities.toArray()).filter((a) => a.typeId === SLEEP_TYPE_ID);
      // 元の就寝は残り、新たな就寝が作成される
      expect(sleeps.length).toBeGreaterThanOrEqual(2);
      const old = await testDb.activities.get("sleep-old" as ActivityId);
      expect(old?.endedAt).toBeNull();
    });
  });

  it("TC-DAC-07-auto: 睡眠が1件も存在しない場合、ダイアログなしで自動作成されデイリードロワーが開く", async () => {
    await seedSleepType(testDb);
    // 睡眠アクティビティを一切シードしない

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "1日を始める（起床）" }));

    // ダイアログ（「就寝がありません。作成しますか？」）が表示されないことを確認
    expect(screen.queryByText(/就寝がありません/)).not.toBeInTheDocument();
    // そのままデイリードロワーが開く
    expect(await screen.findByText("日記")).toBeInTheDocument();
  });

  it("TC-DAC-07: 最新の睡眠が完了済みのとき『就寝がありません。作成しますか？』の確認が表示される", async () => {
    await seedSleepType(testDb);
    // 完了済みの就寝（= 前回の就寝なし扱い）
    await testDb.activities.add(
      buildActivity({
        id: "sleep-done" as ActivityId,
        typeId: SLEEP_TYPE_ID,
        startedAt: hoursAgo(8),
        endedAt: hoursAgo(2),
      }),
    );

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "1日を始める（起床）" }));

    expect(await screen.findByText(/就寝がありません/)).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "昨日の睡眠を作成する" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "別の睡眠を作成する" })).toBeInTheDocument();
  });

  it("TC-DAC-08a: 『昨日の睡眠を作成する』を選ぶと前回デイリーにリンクされた推定睡眠が作成される", async () => {
    await seedSleepType(testDb);
    await testDb.activities.add(
      buildActivity({
        id: "sleep-done" as ActivityId,
        typeId: SLEEP_TYPE_ID,
        startedAt: hoursAgo(8),
        endedAt: hoursAgo(2),
      }),
    );

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "1日を始める（起床）" }));
    await userEvent.click(await screen.findByRole("button", { name: "昨日の睡眠を作成する" }));

    await waitFor(async () => {
      const sleeps = (await testDb.activities.toArray()).filter(
        (a) => a.typeId === SLEEP_TYPE_ID,
      ) as ActivityWithEstimate[];
      // 元の就寝 + 新規推定就寝
      const newSleep = sleeps.find((s) => s.id !== "sleep-done");
      expect(newSleep).toBeDefined();
      expect(newSleep?.startedAtEstimated).toBe(true);
      expect(Date.parse(newSleep!.endedAt as string) - Date.parse(newSleep!.startedAt)).toBe(
        6 * 3600 * 1000,
      );
    });
  });

  it("TC-DAC-08b: 『別の睡眠を作成する』を選ぶと前回デイリーを変更せず推定睡眠が作成される", async () => {
    await seedSleepType(testDb);
    await testDb.activities.add(
      buildActivity({
        id: "sleep-done" as ActivityId,
        typeId: SLEEP_TYPE_ID,
        startedAt: hoursAgo(8),
        endedAt: hoursAgo(2),
      }),
    );

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "1日を始める（起床）" }));
    await userEvent.click(await screen.findByRole("button", { name: "別の睡眠を作成する" }));

    await waitFor(async () => {
      const sleeps = (await testDb.activities.toArray()).filter(
        (a) => a.typeId === SLEEP_TYPE_ID,
      ) as ActivityWithEstimate[];
      const newSleep = sleeps.find((s) => s.id !== "sleep-done");
      expect(newSleep).toBeDefined();
      expect(newSleep?.startedAtEstimated).toBe(true);
      expect(Date.parse(newSleep!.endedAt as string) - Date.parse(newSleep!.startedAt)).toBe(
        6 * 3600 * 1000,
      );
      // 前回デイリーが存在しないのでendBoundaryは未リンクのまま（dailyが1件のみ）
      const dailies = await testDb.dailies.toArray();
      expect(dailies).toHaveLength(1);
    });
  });

  it("TC-DAC-09: 起床フローをキャンセルすると、作成したデイリー・睡眠がロールバックされる", async () => {
    await seedSleepType(testDb);
    // 完了済み睡眠をシードしてダイアログを表示させる
    await testDb.activities.add(
      buildActivity({
        id: "sleep-done" as ActivityId,
        typeId: SLEEP_TYPE_ID,
        startedAt: hoursAgo(8),
        endedAt: hoursAgo(2),
      }),
    );

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "1日を始める（起床）" }));
    await userEvent.click(await screen.findByRole("button", { name: "別の睡眠を作成する" }));
    // デイリードロワーが開く
    await screen.findByText("日記");
    await userEvent.click(await screen.findByRole("button", { name: "キャンセル" }));

    await waitFor(async () => {
      expect(await testDb.dailies.count()).toBe(0);
      const sleeps = (await testDb.activities.toArray()).filter(
        (a) => a.typeId === SLEEP_TYPE_ID && a.id !== "sleep-done",
      );
      expect(sleeps).toHaveLength(0);
    });
  });
});
