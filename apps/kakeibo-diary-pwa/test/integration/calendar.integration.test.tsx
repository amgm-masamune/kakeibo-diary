import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { renderWithProviders } from "./render";
import { focusedDateAtom } from "@/state/ui";
import { buildDaily, buildSeparator } from "./fixtures";
import {
  getWeekDates,
  weekStartOf,
  weekdayHeaders,
  monthLeadingBlanks,
  addDaysYmd,
  addMonthsYmd,
  resolveTodayTarget,
} from "@/lib/domain/calendar";
import type { DailyId, SeparatorId } from "@/lib/domain/types";

// ──────────────────────────────────────────────────────────────
// 純関数テスト（タイムゾーンずれ / 週起点 / ナビ計算 / 今日解決）
// ──────────────────────────────────────────────────────────────
describe("calendar 純関数", () => {
  it("getWeekDates は weekStart 起点の連続7日を返す（日曜始まり）", () => {
    const r = getWeekDates("2026-05-28", 0); // 木曜
    expect(r).toHaveLength(7);
    expect(new Date(`${r[0]}T00:00:00`).getDay()).toBe(0);
    for (let i = 1; i < 7; i++) {
      expect(r[i]).toBe(addDaysYmd(r[0], i));
    }
    expect(r).toContain("2026-05-28");
  });

  it("weekStart=1(月曜) では月曜始まりになる", () => {
    const r = getWeekDates("2026-05-28", 1);
    expect(new Date(`${r[0]}T00:00:00`).getDay()).toBe(1);
    expect(r[0]).toBe("2026-05-25");
  });

  it("getWeekDates は UTC 変換による1日ずれを起こさない（ローカル日付のまま）", () => {
    const r = getWeekDates("2026-03-01", 0); // 日曜
    expect(r[0]).toBe("2026-03-01");
    expect(r[6]).toBe("2026-03-07");
  });

  it("weekdayHeaders は weekStart 起点で並ぶ", () => {
    expect(weekdayHeaders(0)).toEqual(["日", "月", "火", "水", "木", "金", "土"]);
    expect(weekdayHeaders(1)).toEqual(["月", "火", "水", "木", "金", "土", "日"]);
    expect(weekdayHeaders(6)).toEqual(["土", "日", "月", "火", "水", "木", "金"]);
    expect(weekdayHeaders(5)).toEqual(["金", "土", "日", "月", "火", "水", "木"]);
  });

  it("monthLeadingBlanks は weekStart に応じた空白数を返す（2026-05-01 は金曜）", () => {
    expect(monthLeadingBlanks(2026, 5, 0)).toBe(5);
    expect(monthLeadingBlanks(2026, 5, 5)).toBe(0);
    expect(monthLeadingBlanks(2026, 5, 6)).toBe(6);
    expect(monthLeadingBlanks(2026, 5, 1)).toBe(4);
  });

  it("週カレンダーと月カレンダーの週起点が揃う", () => {
    const weekStart = 1;
    const monthFirst = "2026-05-01";
    const weekOfFirst = getWeekDates(monthFirst, weekStart);
    expect(weekOfFirst[0]).toBe(weekStartOf(monthFirst, weekStart));
    expect(monthLeadingBlanks(2026, 5, weekStart)).toBe(
      (new Date(`${monthFirst}T00:00:00`).getDay() - weekStart + 7) % 7,
    );
  });

  it("addDaysYmd は月またぎ・年またぎを正規化する", () => {
    expect(addDaysYmd("2026-05-31", 1)).toBe("2026-06-01");
    expect(addDaysYmd("2026-01-01", -1)).toBe("2025-12-31");
  });

  it("addMonthsYmd は日を移動先の月末でクランプする", () => {
    expect(addMonthsYmd("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonthsYmd("2026-03-15", -1)).toBe("2026-02-15");
    expect(addMonthsYmd("2026-12-10", 1)).toBe("2027-01-10");
  });

  describe("resolveTodayTarget", () => {
    it("進行中デイリーがあればその日付を返す", () => {
      const r = resolveTodayTarget(
        [
          { date: "2026-05-20", endSeparatorId: "s1" },
          { date: "2026-05-21", endSeparatorId: null },
        ],
        "2026-06-01",
      );
      expect(r).toBe("2026-05-21");
    });

    it("完了デイリーのみなら最後の完了デイリーの翌日を返す", () => {
      const r = resolveTodayTarget(
        [
          { date: "2026-05-20", endSeparatorId: "s1" },
          { date: "2026-05-22", endSeparatorId: "s2" },
        ],
        "2026-06-01",
      );
      expect(r).toBe("2026-05-23");
    });

    it("デイリーが無ければ暦上の今日を返す", () => {
      expect(resolveTodayTarget([], "2026-06-01")).toBe("2026-06-01");
    });
  });
});

// ──────────────────────────────────────────────────────────────
// 結合テスト（ナビ・今日ボタン・週開始曜日のUI反映）
// ──────────────────────────────────────────────────────────────
let testDb: KakeiboDB;

/**
 * この実行環境では localStorage が未提供のため、atomWithStorage（weekStartDay 等）の
 * 設定値を注入できるよう、メモリ実装の localStorage を window に差し込む。
 */
function installMemoryLocalStorage(): void {
  const store = new Map<string, string>();
  const mock: Storage = {
    get length(): number {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => (store.has(k) ? (store.get(k) as string) : null),
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
  };
  Object.defineProperty(window, "localStorage", {
    value: mock,
    configurable: true,
    writable: true,
  });
}

beforeEach(async () => {
  installMemoryLocalStorage();
  testDb = await setupTestDb();
});

afterEach(async () => {
  cleanup();
  window.localStorage.clear();
  await cleanupTestDb(testDb);
});

describe("カレンダーナビゲーション 結合", () => {
  it("週モードで『次の週』を押すと7日後の週へフォーカスが移る", async () => {
    renderWithProviders(<DailyPage />, {
      initialValues: [[focusedDateAtom as never, "2026-05-28"]],
    });

    await userEvent.click(await screen.findByLabelText("次の週"));

    expect(
      await screen.findByRole("button", { name: "2026-06-04を選択" }),
    ).toBeInTheDocument();
  });

  it("週モードで『前の週』を押すと7日前の週へフォーカスが移る", async () => {
    renderWithProviders(<DailyPage />, {
      initialValues: [[focusedDateAtom as never, "2026-05-28"]],
    });

    await userEvent.click(await screen.findByLabelText("前の週"));

    expect(
      await screen.findByRole("button", { name: "2026-05-21を選択" }),
    ).toBeInTheDocument();
  });

  it("週開始曜日=月曜の設定で週ストリップが月曜始まりになる", async () => {
    // weekStartDayAtom は atomWithStorage のため、localStorage 経由で設定値を与える
    window.localStorage.setItem("ui.weekStartDay", "1");

    renderWithProviders(<DailyPage />, {
      initialValues: [[focusedDateAtom as never, "2026-05-28"]],
    });

    const buttons = await screen.findAllByRole("button", { name: /を選択$/ });
    expect(buttons[0]).toHaveAccessibleName("2026-05-25を選択");
  });

  it("『今日へ移動』で進行中デイリーの日付へ飛ぶ", async () => {
    const startSep = buildSeparator({
      id: "sep-ongoing" as SeparatorId,
      at: "2026-05-29T06:00:00.000Z",
    });
    const ongoing = buildDaily({
      id: "daily-ongoing" as DailyId,
      startSeparatorId: startSep.id,
      endSeparatorId: null,
      displayStartDate: "2026-05-29",
      displayEndDate: "2026-05-29",
    });
    await testDb.separators.add(startSep);
    await testDb.dailies.add(ongoing);

    renderWithProviders(<DailyPage />, {
      initialValues: [[focusedDateAtom as never, "2026-05-10"]],
    });

    // フォーカス日（2026-05-10）にはデイリーが無いので EmptyDay が出る（=ロード完了）
    expect(
      await screen.findByText("この日の記録はまだありません"),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByLabelText("今日へ移動"));

    expect(
      await screen.findByRole("button", { name: "2026-05-29を選択" }),
    ).toBeInTheDocument();
  });
});
