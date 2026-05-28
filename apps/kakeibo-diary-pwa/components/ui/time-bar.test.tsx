import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TimeBar } from "./time-bar";

describe("TimeBar", () => {
  it("開始時刻と終了時刻のラベルを表示する", () => {
    render(
      <TimeBar
        startedAt="2026-05-27T09:00:00"
        endedAt="2026-05-27T12:00:00"
      />
    );
    expect(screen.getByText("09:00 → 12:00")).toBeInTheDocument();
  });

  it("所要時間を表示する（3時間）", () => {
    render(
      <TimeBar
        startedAt="2026-05-27T09:00:00"
        endedAt="2026-05-27T12:00:00"
      />
    );
    expect(screen.getByText("3時間")).toBeInTheDocument();
  });

  it("所要時間が時間と分の組み合わせの場合も表示する（1時間30分）", () => {
    render(
      <TimeBar
        startedAt="2026-05-27T10:00:00"
        endedAt="2026-05-27T11:30:00"
      />
    );
    expect(screen.getByText("1時間30分")).toBeInTheDocument();
  });

  it("所要時間が分のみの場合（45分）", () => {
    render(
      <TimeBar
        startedAt="2026-05-27T10:00:00"
        endedAt="2026-05-27T10:45:00"
      />
    );
    expect(screen.getByText("45分")).toBeInTheDocument();
  });

  it("endedAt が null のとき '進行中' ラベルを表示する", () => {
    render(
      <TimeBar
        startedAt={new Date(Date.now() - 10 * 60 * 1000).toISOString()}
        endedAt={null}
      />
    );
    // ラベル行にも「進行中」、バッジにも「進行中」が表示される
    const els = screen.getAllByText("進行中");
    expect(els.length).toBeGreaterThanOrEqual(1);
  });

  it("endedAt が null のとき時刻表示が '→ 進行中' を含む", () => {
    render(
      <TimeBar
        startedAt="2026-05-27T08:00:00"
        endedAt={null}
      />
    );
    expect(screen.getByText(/→ 進行中/)).toBeInTheDocument();
  });

  it("目盛りラベル（0h, 6h, 12h, 18h, 24h）が表示される", () => {
    render(
      <TimeBar
        startedAt="2026-05-27T09:00:00"
        endedAt="2026-05-27T10:00:00"
      />
    );
    for (const label of ["0h", "6h", "12h", "18h", "24h"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it("開始と終了が同じ時刻でもクラッシュしない（0分）", () => {
    expect(() =>
      render(
        <TimeBar
          startedAt="2026-05-27T10:00:00"
          endedAt="2026-05-27T10:00:00"
        />
      )
    ).not.toThrow();
  });
});
