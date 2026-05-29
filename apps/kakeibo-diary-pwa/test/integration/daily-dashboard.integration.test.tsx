import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { renderWithProviders } from "./render";
import {
  TEST_DATE,
  buildActivity,
  buildActivityType,
  buildPaymentLabel,
  seedDailyWithSleep,
} from "./fixtures";
import type { ActivityId, ActivityTypeId, PaymentLabelId } from "@/lib/domain/types";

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

  it("TC-DDB-02: デイリーがない場合、ダッシュボード内に『この日の記録はまだありません』が表示される", () => {
    renderWithProviders(<DailyPage />);

    expect(screen.getByText("この日の記録はまだありません")).toBeInTheDocument();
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
});
