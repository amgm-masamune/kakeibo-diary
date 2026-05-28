import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import {
  Icon,
  KindIcon,
  ProjectIcon,
  IconPlus,
  IconClose,
} from "./icon";

describe("Icon（汎用ディスパッチ）", () => {
  it("指定した name に対応する SVG をレンダリングする", () => {
    const { container } = render(<Icon name="plus" />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
  });

  it("aria-hidden が true に設定されている", () => {
    const { container } = render(<Icon name="close" />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
  });

  it("size prop が SVG の width/height に反映される", () => {
    const { container } = render(<Icon name="check" size={32} />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("width")).toBe("32");
    expect(svg?.getAttribute("height")).toBe("32");
  });

  it("className prop が SVG に渡される", () => {
    const { container } = render(<Icon name="edit" className="text-red-500" />);
    const svg = container.querySelector("svg");
    expect(svg?.classList.contains("text-red-500")).toBe(true);
  });
});

describe("IconPlus", () => {
  it("SVG をレンダリングする", () => {
    const { container } = render(<IconPlus />);
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("デフォルトサイズは 20", () => {
    const { container } = render(<IconPlus />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("width")).toBe("20");
  });
});

describe("IconClose", () => {
  it("SVG をレンダリングする", () => {
    const { container } = render(<IconClose />);
    expect(container.querySelector("svg")).not.toBeNull();
  });
});

describe("KindIcon", () => {
  it("既知の kindId に対応するアイコンをレンダリングする", () => {
    const { container } = render(<KindIcon kindId="lunch" />);
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("未知の kindId は null を返す（何もレンダリングしない）", () => {
    const { container } = render(<KindIcon kindId="unknown_xyz" />);
    expect(container.querySelector("svg")).toBeNull();
  });

  it("size prop がアイコンサイズに反映される", () => {
    const { container } = render(<KindIcon kindId="transit" size={24} />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("width")).toBe("24");
  });

  it("デフォルトサイズは 16", () => {
    const { container } = render(<KindIcon kindId="rest" />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("width")).toBe("16");
  });
});

describe("ProjectIcon", () => {
  it("既知のプロジェクト名に対応するアイコンをレンダリングする", () => {
    const { container } = render(<ProjectIcon name="home" />);
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("未知のプロジェクト名は null を返す", () => {
    const { container } = render(<ProjectIcon name="unknown_project" />);
    expect(container.querySelector("svg")).toBeNull();
  });

  it("エイリアス 'life' でもアイコンをレンダリングする", () => {
    const { container } = render(<ProjectIcon name="life" />);
    expect(container.querySelector("svg")).not.toBeNull();
  });
});
