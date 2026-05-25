import { describe, it, expect } from "vitest";
import type {
  Activity,
  ActivityId,
  Daily,
  DailyId,
  DailySeparator,
  DailySeparatorId,
} from "./types";
import { resolveDaily, computeDailyDate } from "./daily-boundaries";

const sid = (s: string) => s as DailySeparatorId;
const did = (s: string) => s as DailyId;
const aaid = (s: string) => s as ActivityId;

function sleep(p: { id: string; startedAt: string; endedAt: string | null }): Activity {
  return {
    id: aaid(p.id),
    title: "sleep",
    body: null,
    startedAt: p.startedAt,
    endedAt: p.endedAt,
    typeId: null,
    importance: "medium",
    parentId: null,
    projectIds: [],
    tagIds: [],
    payments: [],
    orderIndex: 0,
    createdAt: "",
    updatedAt: "",
  };
}

function makeSep(id: string, at: string): DailySeparator {
  return { id: sid(id), at, note: null };
}

function makeDaily(p: {
  id: string;
  startBoundary: Daily["startBoundary"];
  endBoundary?: Daily["endBoundary"];
}): Daily {
  return {
    id: did(p.id),
    body: null,
    tagIds: [],
    startBoundary: p.startBoundary,
    endBoundary: p.endBoundary ?? null,
    createdAt: "",
    updatedAt: "",
  };
}

describe("computeDailyDate (§2.1)", () => {
  it("起床と就寝の中間を含む日付を返す", () => {
    // 5/1 06:00 起床 → 5/2 00:00 就寝 → 中央 5/1 15:00 → date = 5/1
    expect(
      computeDailyDate({
        startedAt: "2026-05-01T06:00:00.000Z",
        sleepStartAt: "2026-05-02T00:00:00.000Z",
      }),
    ).toBe("2026-05-01");
  });

  it("中央がちょうど日付境界の場合は前日に紐づける (§2.1)", () => {
    // 5/2 06:00 起床 → 5/3 18:00 就寝 → 中央 5/3 00:00 → date = 5/2 (前日)
    expect(
      computeDailyDate({
        startedAt: "2026-05-02T06:00:00.000Z",
        sleepStartAt: "2026-05-03T18:00:00.000Z",
      }),
    ).toBe("2026-05-02");
  });

  it("Sleepを含まない場合は (startedAt + endedAt) / 2 の日付を使う", () => {
    // 6:00 ~ 18:00 → 中央 12:00 → 5/3
    expect(
      computeDailyDate({
        startedAt: "2026-05-03T06:00:00.000Z",
        endedAt: "2026-05-03T18:00:00.000Z",
      }),
    ).toBe("2026-05-03");
  });
});

describe("resolveDaily", () => {
  it("Sleepから始まるDailyの派生属性を計算する", () => {
    const sleepStart = sleep({
      id: "s1",
      startedAt: "2026-04-30T22:00:00.000Z", // 前日就寝
      endedAt: "2026-05-01T06:00:00.000Z", // 起床
    });
    const sleepEnd = sleep({
      id: "s2",
      startedAt: "2026-05-01T23:00:00.000Z", // 就寝
      endedAt: "2026-05-02T07:00:00.000Z",
    });
    const daily = makeDaily({
      id: "d1",
      startBoundary: { kind: "wake", refId: aaid("s1") },
      endBoundary: { kind: "wake", refId: aaid("s2") },
    });
    const resolved = resolveDaily(daily, {
      sleepActivitiesById: new Map([
        [sleepStart.id, sleepStart],
        [sleepEnd.id, sleepEnd],
      ]),
      separatorsById: new Map(),
      nextDailyStartedAt: "2026-05-02T07:00:00.000Z",
    });
    expect(resolved.startedAt).toBe("2026-05-01T06:00:00.000Z");
    expect(resolved.endedAt).toBe("2026-05-01T23:00:00.000Z");
    // 中央 = (06:00 + 23:00)/2 = 14:30 → 5/1
    expect(resolved.date).toBe("2026-05-01");
  });

  it("セパレータ起点のDailyを処理できる", () => {
    const sep = makeSep("sep1", "2026-05-01T12:00:00.000Z");
    const nextSep = makeSep("sep2", "2026-05-01T18:00:00.000Z");
    const daily = makeDaily({
      id: "d2",
      startBoundary: { kind: "separator", refId: sid("sep1") },
      endBoundary: { kind: "separator", refId: sid("sep2") },
    });
    const resolved = resolveDaily(daily, {
      sleepActivitiesById: new Map(),
      separatorsById: new Map([
        [sep.id, sep],
        [nextSep.id, nextSep],
      ]),
      nextDailyStartedAt: "2026-05-01T18:00:00.000Z",
    });
    expect(resolved.startedAt).toBe("2026-05-01T12:00:00.000Z");
    expect(resolved.endedAt).toBe("2026-05-01T18:00:00.000Z");
    // 中央 = 15:00 → 5/1
    expect(resolved.date).toBe("2026-05-01");
  });

  it("就寝未確定の場合、前のDailyの date + 1 を仮紐付け (§2.2)", () => {
    const sleepStart = sleep({
      id: "s1",
      startedAt: "2026-05-04T23:00:00.000Z",
      endedAt: "2026-05-05T06:00:00.000Z",
    });
    const daily = makeDaily({
      id: "d3",
      startBoundary: { kind: "wake", refId: aaid("s1") },
      endBoundary: null,
    });
    const resolved = resolveDaily(daily, {
      sleepActivitiesById: new Map([[sleepStart.id, sleepStart]]),
      separatorsById: new Map(),
      nextDailyStartedAt: null,
      previousDailyDate: "2026-05-04",
    });
    expect(resolved.endedAt).toBeNull();
    expect(resolved.date).toBe("2026-05-05");
  });
});
