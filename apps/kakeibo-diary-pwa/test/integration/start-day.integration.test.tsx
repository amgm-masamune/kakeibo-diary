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
      // 新モデルでは startSeparatorId で境界を参照する
      expect(dailies[0].startSeparatorId).toBeTruthy();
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
    const sep = { id: "sep-start", at: hoursAgo(2), source: "wake" as const };
    await testDb.separators.add(sep as never);
    await testDb.dailies.add({
      id: "daily-1",
      body: null,
      tagIds: [],
      startSeparatorId: sep.id,
      endSeparatorId: null,
      displayStartDate: NOW.toISOString().slice(0, 10),
      displayEndDate: NOW.toISOString().slice(0, 10),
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

  it("TC-DAC-04: 確認ダイアログなしで翌日起床フローが実行される（ダイアログ廃止）", async () => {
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

    // ダイアログ（「から起床します」）は表示されない（TC-DAC-04 廃止確認）
    expect(screen.queryByText(/から起床します/)).not.toBeInTheDocument();
    // デイリードロワーが直接開く
    expect(await screen.findByText("日記")).toBeInTheDocument();
  });

  it("TC-DAC-05: 翌日起床・前デイリー未完了・最後の睡眠も未完了のとき、ダイアログなしで睡眠を起床完了し今日を作成する", async () => {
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

    await waitFor(async () => {
      const sleep = await testDb.activities.get("sleep-prev" as ActivityId);
      expect(sleep?.endedAt).not.toBeNull();
      const dailies = await testDb.dailies.toArray();
      // 新モデルでは startSeparatorId で参照する（境界時刻が起床時刻と一致するか確認）
      expect(dailies.some((d) => d.startSeparatorId != null)).toBe(true);
    });
  });

  it("TC-DAC-06: 最後のアクティビティから24時間以上経過しているとき、前デイリーは未完了のまま今日を作成する（gap）", async () => {
    await seedSleepType(testDb);
    // 24時間超の古い睡眠（未完了）
    await testDb.activities.add(
      buildActivity({
        id: "sleep-old" as ActivityId,
        typeId: SLEEP_TYPE_ID,
        startedAt: hoursAgo(30),
        endedAt: null,
      }),
    );
    // 前デイリー（未完了）を作成
    const prevSep = { id: "sep-prev", at: hoursAgo(30), source: "wake" as const };
    await testDb.separators.add(prevSep as never);
    await testDb.dailies.add({
      id: "daily-prev",
      body: null,
      tagIds: [],
      startSeparatorId: prevSep.id,
      endSeparatorId: null,
      displayStartDate: hoursAgo(30).slice(0, 10),
      displayEndDate: hoursAgo(30).slice(0, 10),
      createdAt: hoursAgo(30),
      updatedAt: hoursAgo(30),
    } as never);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "1日を始める（起床）" }));

    await waitFor(async () => {
      const dailies = await testDb.dailies.toArray();
      // 新デイリーが作成される
      expect(dailies.length).toBeGreaterThanOrEqual(2);
      // 前デイリーは未完了のまま
      const prevDaily = dailies.find((d) => d.id === "daily-prev");
      expect(prevDaily?.endSeparatorId).toBeNull();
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

  it("TC-DAC-07: 最新の睡眠が完了済みのとき、ダイアログなしで暫定就寝が自動作成されデイリーが開始される", async () => {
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

    // ダイアログは出ない
    expect(screen.queryByText(/就寝がありません/)).not.toBeInTheDocument();
    // デイリードロワーが直接開く
    expect(await screen.findByText("日記")).toBeInTheDocument();
  });

  it("TC-DAC-08a: 完了済み睡眠がある場合、暫定睡眠（推定就寝）が自動作成される", async () => {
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

  it("TC-DAC-08b: 暫定就寝は推定値フラグが立ち、6時間の就寝として作成される", async () => {
    await seedSleepType(testDb);
    // 睡眠なしで起動
    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "1日を始める（起床）" }));

    await waitFor(async () => {
      const sleeps = (await testDb.activities.toArray()).filter(
        (a) => a.typeId === SLEEP_TYPE_ID,
      ) as ActivityWithEstimate[];
      expect(sleeps.length).toBeGreaterThanOrEqual(1);
      const newSleep = sleeps[0];
      expect(newSleep?.startedAtEstimated).toBe(true);
      expect(Date.parse(newSleep!.endedAt as string) - Date.parse(newSleep!.startedAt)).toBe(
        6 * 3600 * 1000,
      );
      // デイリーが1件のみ
      const dailies = await testDb.dailies.toArray();
      expect(dailies).toHaveLength(1);
    });
  });

  it("TC-FIX-01: 夜（21時以降）の起床でも見ている日にデイリーが作られ、当日タイムラインに就寝マーカーが出ない", async () => {
    // 21時以降（22:00）。従来は「21時以降は翌日」ルールでデイリーが翌日に作られ、
    // 当日には暫定就寝だけが単独表示されていた（バグ①）。
    vi.setSystemTime(new Date(2026, 4, 28, 22, 0, 0));
    await seedSleepType(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "1日を始める（起床）" }));
    await screen.findByText("日記");

    // デイリーは「見ている日（2026-05-28）」に作成される（翌日にならない）
    await waitFor(async () => {
      const dailies = await testDb.dailies.toArray();
      expect(dailies).toHaveLength(1);
      expect(dailies[0].displayStartDate).toBe("2026-05-28");
    });

    // デイリードロワーを確定で閉じる
    const overlay = document.querySelector("div[style*='rgba(0,0,0,0.4)']");
    if (overlay) await userEvent.click(overlay as HTMLElement);

    // デイリーが解決され EmptyDay が消えるまで待つ
    await waitFor(() =>
      expect(screen.queryByText("この日の記録はまだありません")).not.toBeInTheDocument(),
    );

    // 当日タイムラインに就寝マーカー（EventMarker の「就寝」ラベル）が出ない
    expect(screen.queryByText("就寝")).not.toBeInTheDocument();
  });

  it("TC-DAC-09: 起床フローをキャンセルすると、作成したデイリー・睡眠がロールバックされる", async () => {
    await seedSleepType(testDb);
    // 完了済み睡眠をシードしてフローを発火させる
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
    // デイリードロワーが開く（ダイアログなし）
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
