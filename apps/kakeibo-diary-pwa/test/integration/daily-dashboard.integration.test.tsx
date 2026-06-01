import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { focusedDateAtom } from "@/state/ui";
import { renderWithProviders } from "./render";
import {
  TEST_DATE,
  buildActivity,
  buildActivityType,
  buildDaily,
  buildPaymentLabel,
  seedDailyWithSleep,
} from "./fixtures";
import type {
  ActivityId,
  ActivityTypeId,
  DailyId,
  PaymentLabelId,
} from "@/lib/domain/types";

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

describe("DailyDashboard integration", () => {
  it("TC-DDB-01: デイリー画面のカレンダーカード下部にダッシュボードが表示される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    // DailySummary と Timeline の両方に"起床"/"就寝"が表示されるため findAllByText を使う
    expect(await screen.findAllByText("起床")).not.toHaveLength(0);
    expect(screen.getAllByText("就寝")).not.toHaveLength(0);
  });

  it("TC-DDB-02: デイリーがない場合、ダッシュボード内に『この日の記録はまだありません』が表示される", async () => {
    renderWithProviders(<DailyPage />);

    expect(await screen.findByText("この日の記録はまだありません")).toBeInTheDocument();
  });

  it("TC-DDB-04: ダッシュボードに日付・日記・起床/就寝時刻・支出割合が表示される", async () => {
    const { sleepType } = await seedDailyWithSleep(testDb);
    const label = buildPaymentLabel({ id: "label-1" as PaymentLabelId, name: "食費" });
    const payType = buildActivityType({
      id: "type-pay" as ActivityTypeId,
      name: "支払い",
      isPayment: true,
    });
    const activity = buildActivity({
      id: "act-1" as ActivityId,
      title: "朝食",
      startedAt: `${TEST_DATE}T07:00:00.000Z`,
      endedAt: `${TEST_DATE}T07:30:00.000Z`,
      typeId: payType.id,
      payments: [
        {
          amount: 1200,
          labelId: label.id,
          paidAt: TEST_DATE,
          appliedFrom: TEST_DATE,
          appliedUntil: TEST_DATE,
        },
      ],
    });

    await testDb.paymentLabels.add(label);
    await testDb.activityTypes.add(payType);
    await testDb.activityTypes.update(sleepType.id, { isPayment: false });
    await testDb.activities.add(activity);

    renderWithProviders(<DailyPage />);

    expect(await screen.findByText(TEST_DATE)).toBeInTheDocument();
    expect(screen.getAllByText("起床")).not.toHaveLength(0);
    expect(screen.getAllByText("就寝")).not.toHaveLength(0);
    expect(screen.getByText("支出割合")).toBeInTheDocument();
  });

  it("TC-DDB-05: ダッシュボードの日記をタップするとデイリー用ドロワーが開く", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("本文"));
    expect(await screen.findByText("日記")).toBeInTheDocument();
  });

  it("TC-DDB-06: ダッシュボードの起床/就寝時刻をタップするとデイリー用ドロワーが開く", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click((await screen.findAllByText("起床"))[0]);
    expect(await screen.findByText("日記")).toBeInTheDocument();
  });

  it("TC-DDB-03: 『1日を始める（起床）』で起床フローを経てデイリーが作成され、デイリードロワーが開く", async () => {
    await testDb.activityTypes.add(
      buildActivityType({ id: "type-sleep" as ActivityTypeId, name: "就寝", isSleep: true }),
    );

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "1日を始める（起床）" }));
    // 前回の就寝が無い → 「就寝がありません。作成しますか？」
    await userEvent.click(await screen.findByRole("button", { name: "作成しない" }));

    expect(await screen.findByText("日記")).toBeInTheDocument();
    await waitFor(async () => {
      expect(await testDb.dailies.count()).toBe(1);
    });
  });

  it("TC-DDB-12: 週カレンダーで別日を選択すると、日記がその日の内容に切り替わる", async () => {
    const sleepType = buildActivityType({
      id: "type-sleep" as ActivityTypeId,
      name: "就寝",
      isSleep: true,
    });
    // A の終了境界 = B の開始境界（1つの睡眠が2つのデイリーを跨ぐ）。
    const aPrev = buildActivity({
      id: "a-prev" as ActivityId,
      typeId: sleepType.id,
      startedAt: "2026-05-28T00:30:00.000Z",
      endedAt: "2026-05-28T06:30:00.000Z",
    });
    const shared = buildActivity({
      id: "shared-sleep" as ActivityId,
      typeId: sleepType.id,
      startedAt: "2026-05-28T23:30:00.000Z",
      endedAt: "2026-05-29T06:30:00.000Z",
    });
    const bNext = buildActivity({
      id: "b-next" as ActivityId,
      typeId: sleepType.id,
      startedAt: "2026-05-29T23:30:00.000Z",
      endedAt: null,
    });
    const dailyA = buildDaily({
      id: "daily-a" as DailyId,
      body: "Aの日記",
      startBoundary: { kind: "wake", refId: aPrev.id },
      endBoundary: { kind: "wake", refId: shared.id },
    });
    const dailyB = buildDaily({
      id: "daily-b" as DailyId,
      body: "Bの日記",
      startBoundary: { kind: "wake", refId: shared.id },
      endBoundary: { kind: "wake", refId: bNext.id },
    });

    await testDb.activityTypes.add(sleepType);
    await testDb.activities.bulkAdd([aPrev, shared, bNext]);
    await testDb.dailies.bulkAdd([dailyA, dailyB]);

    // focusedDate の既定はモジュール読込時の実日付になるため、表示日を明示注入する。
    renderWithProviders(<DailyPage />, {
      initialValues: [[focusedDateAtom as never, "2026-05-28"]],
    });

    expect(await screen.findByText("Aの日記")).toBeInTheDocument();

    await userEvent.click(await screen.findByRole("button", { name: "2026-05-29を選択" }));

    expect(await screen.findByText("Bの日記")).toBeInTheDocument();
  });

  it("TC-DDB-13: ダッシュボードの日記は複数行のテキストとして表示される", async () => {
    const { daily } = await seedDailyWithSleep(testDb);
    await testDb.dailies.update(daily.id, { body: "1行目\n2行目" });

    renderWithProviders(<DailyPage />);

    expect(await screen.findByText("1行目")).toBeInTheDocument();
    expect(screen.getByText("2行目")).toBeInTheDocument();
  });

  it("TC-DDB-14（廃止）: ダッシュボード全体タップは無効になっており、日付テキストをタップしてもドロワーは開かない", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    // 日付テキストはタップ可能な要素ではなくなった（【修正】TC-DDB-14廃止）
    await userEvent.click(await screen.findByText(TEST_DATE));
    expect(screen.queryByText("日記")).not.toBeInTheDocument();
  });

  it("TC-DDB-13-empty: 日記がない場合、ダッシュボードに『まだ日記はありません』が半透明表示される", async () => {
    const { daily } = await seedDailyWithSleep(testDb);
    // body を null に設定
    await testDb.dailies.update(daily.id, { body: null });

    renderWithProviders(<DailyPage />);

    expect(await screen.findByText("まだ日記はありません")).toBeInTheDocument();
  });

  it("TC-DDB-13-empty-tap: 『まだ日記はありません』をタップするとデイリードロワーが開く", async () => {
    const { daily } = await seedDailyWithSleep(testDb);
    await testDb.dailies.update(daily.id, { body: null });

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("まだ日記はありません"));
    expect(await screen.findByText("日記")).toBeInTheDocument();
  });
});
