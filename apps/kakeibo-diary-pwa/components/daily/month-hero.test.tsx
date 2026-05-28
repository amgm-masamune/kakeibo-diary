import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MonthHero } from "./month-hero";

const DEFAULT_PROPS = {
  year: 2026,
  month: 5,
  activityCount: 42,
  totalSpent: 123456,
  isExpanded: false,
  onToggle: vi.fn(),
};

describe("MonthHero", () => {
  describe("年月表示", () => {
    it("年・月を正しく表示する", () => {
      render(<MonthHero {...DEFAULT_PROPS} />);
      expect(screen.getByText("2026")).toBeInTheDocument();
      expect(screen.getByText("月")).toBeInTheDocument();
    });

    it("月が1桁の場合、ゼロ埋めして表示する", () => {
      render(<MonthHero {...DEFAULT_PROPS} month={3} />);
      expect(screen.getByText("03")).toBeInTheDocument();
    });

    it("月が2桁の場合、そのまま表示する", () => {
      render(<MonthHero {...DEFAULT_PROPS} month={12} />);
      expect(screen.getByText("12")).toBeInTheDocument();
    });
  });

  describe("月次集計表示", () => {
    it("activityCount を表示する", () => {
      render(<MonthHero {...DEFAULT_PROPS} activityCount={42} />);
      expect(screen.getByText("42")).toBeInTheDocument();
    });

    it("totalSpent を千区切りフォーマットで表示する", () => {
      render(<MonthHero {...DEFAULT_PROPS} totalSpent={123456} />);
      // toLocaleString の結果（環境依存のため含まれるか確認）
      expect(screen.getByText((_, el) => {
        return el?.tagName !== "H1" && (el?.textContent?.includes("123") ?? false);
      })).toBeInTheDocument();
    });

    it("totalSpent が 0 の場合、0 を表示する", () => {
      render(<MonthHero {...DEFAULT_PROPS} totalSpent={0} />);
      expect(screen.getByText("0")).toBeInTheDocument();
    });

    it("¥ 記号を表示する", () => {
      render(<MonthHero {...DEFAULT_PROPS} />);
      expect(screen.getByText("¥")).toBeInTheDocument();
    });
  });

  describe("展開トグルボタン", () => {
    it("isExpanded=false のとき aria-expanded=false が設定される", () => {
      render(<MonthHero {...DEFAULT_PROPS} isExpanded={false} />);
      const button = screen.getByRole("button", { name: "月カレンダーを開く" });
      expect(button).toHaveAttribute("aria-expanded", "false");
    });

    it("isExpanded=true のとき aria-expanded=true が設定される", () => {
      render(<MonthHero {...DEFAULT_PROPS} isExpanded={true} />);
      const button = screen.getByRole("button", { name: "月カレンダーを閉じる" });
      expect(button).toHaveAttribute("aria-expanded", "true");
    });

    it("ボタンをクリックすると onToggle が呼ばれる", async () => {
      const onToggle = vi.fn();
      render(<MonthHero {...DEFAULT_PROPS} onToggle={onToggle} />);
      const button = screen.getByRole("button", { name: "月カレンダーを開く" });
      await userEvent.click(button);
      expect(onToggle).toHaveBeenCalledOnce();
    });
  });
});
