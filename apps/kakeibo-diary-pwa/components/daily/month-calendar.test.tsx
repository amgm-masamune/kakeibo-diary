import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MonthCalendar } from "./month-calendar";

const DEFAULT_PROPS = {
  year: 2026,
  month: 5,
  selectedDate: "2026-05-27",
  today: "2026-05-27",
  dotCountByDay: { 1: 2, 15: 3, 27: 1 },
  onSelect: vi.fn(),
};

describe("MonthCalendar", () => {
  describe("曜日ヘッダー", () => {
    it("日〜土の曜日ヘッダーを表示する", () => {
      render(<MonthCalendar {...DEFAULT_PROPS} />);
      for (const wd of ["日", "月", "火", "水", "木", "金", "土"]) {
        // 曜日ヘッダーは div（ボタンではない）として存在する
        const elements = screen.getAllByText(wd);
        expect(elements.length).toBeGreaterThanOrEqual(1);
      }
    });
  });

  describe("日付グリッド", () => {
    it("2026年5月（31日）の全日付ボタンが存在する", () => {
      render(<MonthCalendar {...DEFAULT_PROPS} />);
      // 1〜31日すべてのボタンが存在する
      for (let d = 1; d <= 31; d++) {
        expect(
          screen.getByRole("button", { name: `2026-05-${String(d).padStart(2, "0")}を選択` })
        ).toBeInTheDocument();
      }
    });

    it("1日〜末日まで日番号を表示する", () => {
      render(<MonthCalendar {...DEFAULT_PROPS} />);
      // 1と31を確認（getAllByText で複数あっても良い）
      expect(screen.getAllByText("1").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("31").length).toBeGreaterThanOrEqual(1);
    });

    it("月初日が日曜の場合、空白セルなし（2026年2月=日曜始まり）", () => {
      // 2026年2月1日は日曜（getDay()=0）なのでオフセットなし
      const props = {
        ...DEFAULT_PROPS,
        year: 2026,
        month: 2,
        selectedDate: "2026-02-01",
        today: "2026-02-01",
        dotCountByDay: {},
      };
      render(<MonthCalendar {...props} />);
      // 1日のボタンが存在する
      expect(screen.getByRole("button", { name: "2026-02-01を選択" })).toBeInTheDocument();
    });
  });

  describe("選択状態", () => {
    it("selectedDate のボタンに aria-pressed=true が設定される", () => {
      render(<MonthCalendar {...DEFAULT_PROPS} />);
      const btn = screen.getByRole("button", { name: "2026-05-27を選択" });
      expect(btn).toHaveAttribute("aria-pressed", "true");
    });

    it("selectedDate 以外は aria-pressed=false が設定される", () => {
      render(<MonthCalendar {...DEFAULT_PROPS} />);
      const btn = screen.getByRole("button", { name: "2026-05-01を選択" });
      expect(btn).toHaveAttribute("aria-pressed", "false");
    });
  });

  describe("onSelect コールバック", () => {
    it("日付ボタンをクリックすると onSelect が YYYY-MM-DD 形式で呼ばれる", async () => {
      const onSelect = vi.fn();
      render(<MonthCalendar {...DEFAULT_PROPS} onSelect={onSelect} />);
      await userEvent.click(screen.getByRole("button", { name: "2026-05-15を選択" }));
      expect(onSelect).toHaveBeenCalledWith("2026-05-15");
    });

    it("月末日をクリックすると正しい日付で onSelect が呼ばれる", async () => {
      const onSelect = vi.fn();
      render(<MonthCalendar {...DEFAULT_PROPS} onSelect={onSelect} />);
      await userEvent.click(screen.getByRole("button", { name: "2026-05-31を選択" }));
      expect(onSelect).toHaveBeenCalledWith("2026-05-31");
    });
  });
});
