import { describe, it, expect } from "vitest";
import type { Activity, ActivityId } from "./types";
import {
  resolveTimeConstraints,
  detectConflicts,
  type ConstraintResult,
} from "./activity-constraints";

const aid = (s: string) => s as ActivityId;

interface MakeActivityInput {
  id: string;
  startedAt: string;
  endedAt?: string | null;
  title?: string;
  parentId?: ActivityId | null;
  orderIndex?: number;
}

function makeActivity(p: MakeActivityInput): Activity {
  return {
    id: aid(p.id),
    title: p.title ?? "x",
    body: null,
    startedAt: p.startedAt,
    endedAt: p.endedAt ?? null,
    typeId: null,
    importance: "medium",
    parentId: p.parentId ?? null,
    projectIds: [],
    tagIds: [],
    payments: [],
    orderIndex: p.orderIndex ?? 0,
    createdAt: "2026-05-20T00:00:00.000Z",
    updatedAt: "2026-05-20T00:00:00.000Z",
  };
}

describe("親不可侵制約 (§4.1)", () => {
  it("子のstartedAtが親より前なら、親のstartedAtを子に合わせて拡張する", () => {
    const parent = makeActivity({
      id: "p",
      startedAt: "2026-05-20T10:00:00.000Z",
      endedAt: "2026-05-20T12:00:00.000Z",
    });
    const child = makeActivity({
      id: "c",
      parentId: aid("p"),
      startedAt: "2026-05-20T09:30:00.000Z",
      endedAt: "2026-05-20T11:00:00.000Z",
    });

    const result = resolveTimeConstraints({
      target: child,
      siblings: [],
      ancestors: [parent],
    });

    expect(result.updates.get("p")?.startedAt).toBe("2026-05-20T09:30:00.000Z");
  });

  it("子のendedAtが親より後なら、親のendedAtを子に合わせて拡張する", () => {
    const parent = makeActivity({
      id: "p",
      startedAt: "2026-05-20T10:00:00.000Z",
      endedAt: "2026-05-20T12:00:00.000Z",
    });
    const child = makeActivity({
      id: "c",
      parentId: aid("p"),
      startedAt: "2026-05-20T11:00:00.000Z",
      endedAt: "2026-05-20T13:00:00.000Z",
    });

    const result = resolveTimeConstraints({
      target: child,
      siblings: [],
      ancestors: [parent],
    });

    expect(result.updates.get("p")?.endedAt).toBe("2026-05-20T13:00:00.000Z");
  });

  it("祖父も連鎖的に拡張される", () => {
    const grand = makeActivity({
      id: "g",
      startedAt: "2026-05-20T11:00:00.000Z",
      endedAt: "2026-05-20T12:00:00.000Z",
    });
    const parent = makeActivity({
      id: "p",
      parentId: aid("g"),
      startedAt: "2026-05-20T11:00:00.000Z",
      endedAt: "2026-05-20T12:00:00.000Z",
    });
    const child = makeActivity({
      id: "c",
      parentId: aid("p"),
      startedAt: "2026-05-20T10:00:00.000Z",
      endedAt: "2026-05-20T13:00:00.000Z",
    });

    const result = resolveTimeConstraints({
      target: child,
      siblings: [],
      ancestors: [parent, grand],
    });

    expect(result.updates.get("p")?.startedAt).toBe("2026-05-20T10:00:00.000Z");
    expect(result.updates.get("p")?.endedAt).toBe("2026-05-20T13:00:00.000Z");
    expect(result.updates.get("g")?.startedAt).toBe("2026-05-20T10:00:00.000Z");
    expect(result.updates.get("g")?.endedAt).toBe("2026-05-20T13:00:00.000Z");
  });
});

describe("兄弟衝突 (§4.2)", () => {
  it("直前の兄弟の終了が編集対象の開始より後なら、兄弟の終了を縮める", () => {
    const prev = makeActivity({
      id: "prev",
      startedAt: "2026-05-20T10:00:00.000Z",
      endedAt: "2026-05-20T11:30:00.000Z",
      orderIndex: 0,
    });
    const target = makeActivity({
      id: "t",
      startedAt: "2026-05-20T11:00:00.000Z",
      endedAt: "2026-05-20T12:00:00.000Z",
      orderIndex: 1,
    });

    const result = resolveTimeConstraints({
      target,
      siblings: [prev],
      ancestors: [],
    });

    expect(result.updates.get("prev")?.endedAt).toBe("2026-05-20T11:00:00.000Z");
  });

  it("直前の兄弟の長さがゼロ以下になる場合はerrorを返す", () => {
    const prev = makeActivity({
      id: "prev",
      startedAt: "2026-05-20T11:00:00.000Z",
      endedAt: "2026-05-20T12:00:00.000Z",
      orderIndex: 0,
    });
    const target = makeActivity({
      id: "t",
      startedAt: "2026-05-20T10:00:00.000Z",
      endedAt: "2026-05-20T11:30:00.000Z",
      orderIndex: 1,
    });

    const result = resolveTimeConstraints({
      target,
      siblings: [prev],
      ancestors: [],
    });
    expect(result.errors.length).toBeGreaterThan(0);
  });
});

describe("detectConflicts (編集UI用 注意表示)", () => {
  it("親範囲超えを検出", () => {
    const parent = makeActivity({
      id: "p",
      startedAt: "2026-05-20T10:00:00.000Z",
      endedAt: "2026-05-20T12:00:00.000Z",
    });
    const draft = makeActivity({
      id: "c",
      parentId: aid("p"),
      startedAt: "2026-05-20T09:00:00.000Z",
      endedAt: "2026-05-20T11:00:00.000Z",
    });
    const conflicts = detectConflicts({ draft, siblings: [], ancestors: [parent] });
    expect(conflicts.some((c) => c.kind === "parent-overrun")).toBe(true);
  });

  it("兄弟衝突を検出", () => {
    const prev = makeActivity({
      id: "prev",
      startedAt: "2026-05-20T10:00:00.000Z",
      endedAt: "2026-05-20T12:00:00.000Z",
      orderIndex: 0,
    });
    const draft = makeActivity({
      id: "t",
      startedAt: "2026-05-20T11:00:00.000Z",
      endedAt: "2026-05-20T13:00:00.000Z",
      orderIndex: 1,
    });
    const conflicts = detectConflicts({ draft, siblings: [prev], ancestors: [] });
    expect(conflicts.some((c) => c.kind === "sibling-overlap")).toBe(true);
  });
});

// Type checks
const _t1: ConstraintResult = { updates: new Map(), errors: [] };
void _t1;
