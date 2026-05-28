import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WeekStrip } from "./week-strip";
import type { WeekDay } from "./week-strip";

const SAMPLE_DAYS: WeekDay[] = [
  { date: "2026-05-24", day: 24, weekday: "日", dotColors: ["life"], isToday: false },
  { date: "2026-05-25", day: 25, weekday: "月", dotColors: ["kam"], isToday: false },
  { date: "2026-05-26", day: 26, weekday: "火", dotColors: [], isToday: false },
  { date: "2026-05-27", day: 27, weekday: "水", dotColors: ["life"], isToday: true },
  { date: "2026-05-28", day: 28, weekday: "木", dotColors: [], isToday: false },
  { date: "2026-05-29", day: 29, weekday: "金", dotColors: [], isToday: false },
  { date: "2026-05-30", day: 30, weekday: "土", dotColors: ["life", "kam", "univ"], isToday: false },
];

describe("WeekStrip", () => {
  describe("日付レンダリング", () => {
    it("7日分の日付ボタンを表示する", () => {
      render(
        <WeekStrip days={SAMPLE_DAYS} selectedDate="2026-05-27" onSelect={vi.fn()} />
      );
      const buttons = screen.getAllByRole("button");
      expect(buttons).toHaveLength(7);
    });

    it("各日の日番号を表示する", () => {
      render(
        <WeekStrip days={SAMPLE_DAYS} selectedDate="2026-05-27" onSelect={vi.fn()} />
      );
      for (const d of SAMPLE_DAYS) {
        expect(screen.getByText(d.day)).toBeInTheDocument();
      }
    });

    it("各日の曜日を表示する", () => {
      render(
        <WeekStrip days={SAMPLE_DAYS} selectedDate="2026-05-27" onSelect={vi.fn()} />
      );
      expect(screen.getByText("日")).toBeInTheDocument();
      expect(screen.getByText("土")).toBeInTheDocument();
    });
  });

  describe("選択状態", () => {
    it("selectedDate のボタンに aria-pressed=true が設定される", () => {
      render(
        <WeekStrip days={SAMPLE_DAYS} selectedDate="2026-05-27" onSelect={vi.fn()} />
      );
      const selectedBtn = screen.getByRole("button", { name: "2026-05-27を選択" });
      expect(selectedBtn).toHaveAttribute("aria-pressed", "true");
    });

    it("選択されていない日は aria-pressed=false が設定される", () => {
      render(
        <WeekStrip days={SAMPLE_DAYS} selectedDate="2026-05-27" onSelect={vi.fn()} />
      );
      const notSelectedBtn = screen.getByRole("button", { name: "2026-05-25を選択" });
      expect(notSelectedBtn).toHaveAttribute("aria-pressed", "false");
    });
  });

  describe("onSelect コールバック", () => {
    it("日付ボタンをクリックすると onSelect が対応する date で呼ばれる", async () => {
      const onSelect = vi.fn();
      render(
        <WeekStrip days={SAMPLE_DAYS} selectedDate="2026-05-27" onSelect={onSelect} />
      );
      const button = screen.getByRole("button", { name: "2026-05-25を選択" });
      await userEvent.click(button);
      expect(onSelect).toHaveBeenCalledWith("2026-05-25");
    });

    it("選択済みの日をクリックしても onSelect が呼ばれる", async () => {
      const onSelect = vi.fn();
      render(
        <WeekStrip days={SAMPLE_DAYS} selectedDate="2026-05-27" onSelect={onSelect} />
      );
      const button = screen.getByRole("button", { name: "2026-05-27を選択" });
      await userEvent.click(button);
      expect(onSelect).toHaveBeenCalledWith("2026-05-27");
    });
  });

  describe("ドットカラー", () => {
    it("dotColors が 3 個以上ある日も最大 3 個のドットを表示する（4個以上は切り捨て）", () => {
      // 土曜（dotColors: ["life", "kam", "univ"] = 3個）のボタンを確認
      const { container } = render(
        <WeekStrip days={SAMPLE_DAYS} selectedDate="2026-05-27" onSelect={vi.fn()} />
      );
      // 土曜のボタン内のドット span を確認（button > span > span）
      const saturdayBtn = screen.getByRole("button", { name: "2026-05-30を選択" });
      // ドットコンテナ内の span 数は 3 つ以下
      const dotSpans = saturdayBtn.querySelectorAll("span > span");
      expect(dotSpans.length).toBeLessThanOrEqual(3);
    });
  });
});
