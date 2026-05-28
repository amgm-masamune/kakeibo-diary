import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { KindBadge, KindBadgeList, ImportancePill, ProjectSubBadge } from "./kind-badge";

describe("KindBadge", () => {
  it("既知の kindId のラベルを表示する", () => {
    render(<KindBadge kindId="lunch" />);
    expect(screen.getByText("昼食")).toBeInTheDocument();
  });

  it("未知の kindId は何も描画しない", () => {
    const { container } = render(<KindBadge kindId="unknown_kind" />);
    expect(container.firstChild).toBeNull();
  });

  it("アイコンを含む span をレンダリングする", () => {
    const { container } = render(<KindBadge kindId="transit" />);
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("sm サイズと md サイズの両方でレンダリングできる", () => {
    const { rerender } = render(<KindBadge kindId="bath" size="md" />);
    expect(screen.getByText("入浴")).toBeInTheDocument();
    rerender(<KindBadge kindId="bath" size="sm" />);
    expect(screen.getByText("入浴")).toBeInTheDocument();
  });
});

describe("KindBadgeList", () => {
  it("複数の kindId バッジを表示する", () => {
    render(<KindBadgeList kindIds={["lunch", "transit"]} />);
    expect(screen.getByText("昼食")).toBeInTheDocument();
    expect(screen.getByText("移動")).toBeInTheDocument();
  });

  it("空配列は何も描画しない", () => {
    const { container } = render(<KindBadgeList kindIds={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("max を超えた分は '+N' バッジで表示する", () => {
    render(
      <KindBadgeList
        kindIds={["lunch", "transit", "shopping", "bath", "rest"]}
        max={3}
      />
    );
    expect(screen.getByText("+2")).toBeInTheDocument();
  });

  it("max がちょうどの場合は '+N' バッジを表示しない", () => {
    const { queryByText } = render(
      <KindBadgeList kindIds={["lunch", "transit"]} max={2} />
    );
    expect(queryByText(/^\+/)).toBeNull();
  });

  it("max 未指定の場合は全件表示する", () => {
    render(<KindBadgeList kindIds={["lunch", "transit", "shopping"]} />);
    expect(screen.getByText("昼食")).toBeInTheDocument();
    expect(screen.getByText("移動")).toBeInTheDocument();
    expect(screen.getByText("買い物")).toBeInTheDocument();
  });
});

describe("ImportancePill", () => {
  it("level が 'high' のとき 'HIGH' を表示する", () => {
    render(<ImportancePill level="high" />);
    expect(screen.getByText("HIGH")).toBeInTheDocument();
  });

  it("level が 'medium' のとき何も表示しない", () => {
    const { container } = render(<ImportancePill level="medium" />);
    expect(container.firstChild).toBeNull();
  });

  it("level が 'low' のとき何も表示しない", () => {
    const { container } = render(<ImportancePill level="low" />);
    expect(container.firstChild).toBeNull();
  });
});

describe("ProjectSubBadge", () => {
  it("プロジェクトタイトルを表示する", () => {
    render(<ProjectSubBadge project={{ color: "life", title: "ライフ" }} />);
    expect(screen.getByText("ライフ")).toBeInTheDocument();
  });

  it("color が空のとき何も表示しない", () => {
    const { container } = render(
      <ProjectSubBadge project={{ color: "", title: "ライフ" }} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("title が空のとき何も表示しない", () => {
    const { container } = render(
      <ProjectSubBadge project={{ color: "life", title: "" }} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("sm / md サイズの両方でレンダリングできる", () => {
    const { rerender } = render(
      <ProjectSubBadge project={{ color: "kam", title: "鎌倉" }} size="md" />
    );
    expect(screen.getByText("鎌倉")).toBeInTheDocument();
    rerender(<ProjectSubBadge project={{ color: "kam", title: "鎌倉" }} size="sm" />);
    expect(screen.getByText("鎌倉")).toBeInTheDocument();
  });
});
