import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Timeline } from "@/components/timeline/timeline";
import type {
  ActivityId,
  ActivityTypeId,
  DailyId,
  SeparatorId,
  ProjectId,
  ResolvedDaily,
} from "@/lib/domain/types";
import {
  TEST_DATE,
  buildActivity,
  buildActivityType,
  buildProject,
} from "./fixtures";

function buildResolvedDaily(overrides: Partial<ResolvedDaily>): ResolvedDaily {
  return {
    id: "daily-1" as DailyId,
    body: null,
    tagIds: [],
    startSeparatorId: "sep-1" as SeparatorId,
    endSeparatorId: null,
    createdAt: TEST_DATE + "T00:00:00.000Z",
    updatedAt: TEST_DATE + "T00:00:00.000Z",
    startedAt: `${TEST_DATE}T06:00:00.000Z`,
    endedAt: null,
    date: TEST_DATE,
    ...overrides,
  };
}

describe("Timeline auto scroll", () => {
  it("TC-TML-01: 当日かつ未終了のデイリーなら最下部へ自動スクロールされる", () => {
    const scrollSpy = vi.spyOn(HTMLElement.prototype, "scrollIntoView");

    const type = buildActivityType({ id: "type-1" as ActivityTypeId, name: "移動" });
    const project = buildProject({ id: "proj-1" as ProjectId, title: "旅行" });
    const activity = buildActivity({
      id: "act-1" as ActivityId,
      title: "移動",
      startedAt: `${TEST_DATE}T08:00:00.000Z`,
      endedAt: `${TEST_DATE}T09:00:00.000Z`,
      typeId: type.id,
      projectIds: [project.id],
    });

    render(
      <Timeline
        activities={[activity]}
        daily={buildResolvedDaily({ endedAt: null, date: TEST_DATE })}
        dateKey={TEST_DATE}
        activityTypesById={new Map([[type.id, type]])}
        projectsById={new Map([[project.id, project]])}
        paymentLabelsById={new Map()}
        onSelectActivity={() => undefined}
      />,
    );

    expect(scrollSpy).toHaveBeenCalled();
    scrollSpy.mockRestore();
  });

  it("TC-TML-02: 当日以外または終了済みデイリーでは自動スクロールされない", () => {
    const scrollSpy = vi.spyOn(HTMLElement.prototype, "scrollIntoView");

    const type = buildActivityType({ id: "type-2" as ActivityTypeId, name: "作業" });
    const activity = buildActivity({
      id: "act-2" as ActivityId,
      title: "作業",
      startedAt: `2026-05-27T08:00:00.000Z`,
      endedAt: `2026-05-27T09:00:00.000Z`,
      typeId: type.id,
    });

    render(
      <Timeline
        activities={[activity]}
        daily={buildResolvedDaily({
          date: "2026-05-27",
          endedAt: "2026-05-27T23:00:00.000Z",
        })}
        dateKey="2026-05-27"
        activityTypesById={new Map([[type.id, type]])}
        projectsById={new Map()}
        paymentLabelsById={new Map()}
        onSelectActivity={() => undefined}
      />,
    );

    expect(scrollSpy).not.toHaveBeenCalled();
    scrollSpy.mockRestore();
  });
});

describe("Timeline ネスト表示（要件: 親アクティビティのカードの中に表示）", () => {
  it("孫（子の子）アクティビティも再帰的にタイムラインへ表示される", () => {
    const type = buildActivityType({ id: "type-n" as ActivityTypeId, name: "作業" });
    const root = buildActivity({
      id: "n-root" as ActivityId,
      title: "ルート活動",
      startedAt: `${TEST_DATE}T08:00:00.000Z`,
      endedAt: null,
      typeId: type.id,
    });
    const child = buildActivity({
      id: "n-child" as ActivityId,
      title: "子活動",
      startedAt: `${TEST_DATE}T08:10:00.000Z`,
      endedAt: null,
      typeId: type.id,
      parentId: root.id,
      orderIndex: 0,
    });
    const grandchild = buildActivity({
      id: "n-grand" as ActivityId,
      title: "孫活動",
      startedAt: `${TEST_DATE}T08:20:00.000Z`,
      endedAt: null,
      typeId: type.id,
      parentId: child.id,
      orderIndex: 0,
    });

    render(
      <Timeline
        activities={[root, child, grandchild]}
        daily={buildResolvedDaily({ endedAt: null, date: TEST_DATE })}
        dateKey={TEST_DATE}
        activityTypesById={new Map([[type.id, type]])}
        projectsById={new Map()}
        paymentLabelsById={new Map()}
        onSelectActivity={() => undefined}
      />,
    );

    // 以前は1階層しか描画されず孫が消えていた。再帰描画で3階層すべて表示される。
    expect(screen.getByText("ルート活動")).toBeInTheDocument();
    expect(screen.getByText("子活動")).toBeInTheDocument();
    expect(screen.getByText("孫活動")).toBeInTheDocument();
  });

  it("TC-NEW-03: 子（サブ）アクティビティが親アクティビティのカードの内側に描画される", () => {
    const type = buildActivityType({ id: "type-n2" as ActivityTypeId, name: "作業" });
    const root = buildActivity({
      id: "p-root" as ActivityId,
      title: "親アクティビティ",
      startedAt: `${TEST_DATE}T08:00:00.000Z`,
      endedAt: null,
      typeId: type.id,
    });
    const child = buildActivity({
      id: "p-child" as ActivityId,
      title: "サブアクティビティ",
      startedAt: `${TEST_DATE}T08:10:00.000Z`,
      endedAt: null,
      typeId: type.id,
      parentId: root.id,
      orderIndex: 0,
    });

    render(
      <Timeline
        activities={[root, child]}
        daily={buildResolvedDaily({ endedAt: null, date: TEST_DATE })}
        dateKey={TEST_DATE}
        activityTypesById={new Map([[type.id, type]])}
        projectsById={new Map()}
        paymentLabelsById={new Map()}
        onSelectActivity={() => undefined}
      />,
    );

    // 親カード（"親アクティビティ" を含む最も近い role=button 要素）の内側に
    // 子（"サブアクティビティ"）が描画されている。
    const parentCard = screen.getByText("親アクティビティ").closest('[role="button"]');
    expect(parentCard).not.toBeNull();
    expect(parentCard).toHaveTextContent("サブアクティビティ");
  });

  it("TC-NEW-02: プロジェクト未指定のアクティビティに『未分類』見出しが表示されない", () => {
    const type = buildActivityType({ id: "type-u" as ActivityTypeId, name: "作業" });
    const activity = buildActivity({
      id: "u-1" as ActivityId,
      title: "プロジェクトなし活動",
      startedAt: `${TEST_DATE}T08:00:00.000Z`,
      endedAt: `${TEST_DATE}T09:00:00.000Z`,
      typeId: type.id,
      projectIds: [],
    });

    render(
      <Timeline
        activities={[activity]}
        daily={buildResolvedDaily({ endedAt: null, date: TEST_DATE })}
        dateKey={TEST_DATE}
        activityTypesById={new Map([[type.id, type]])}
        projectsById={new Map()}
        paymentLabelsById={new Map()}
        onSelectActivity={() => undefined}
      />,
    );

    expect(screen.getByText("プロジェクトなし活動")).toBeInTheDocument();
    expect(screen.queryByText("未分類")).not.toBeInTheDocument();
  });

  it("TC-NEW-05: 範囲内の睡眠アクティビティが、就寝マーカーに加えてカードとしても表示される", () => {
    const sleepType = buildActivityType({ id: "type-sleep" as ActivityTypeId, name: "就寝", isSleep: true });
    const sleep = buildActivity({
      id: "slp-1" as ActivityId,
      title: "夜の睡眠",
      startedAt: `${TEST_DATE}T22:00:00.000Z`,
      endedAt: null,
      typeId: sleepType.id,
    });

    render(
      <Timeline
        activities={[sleep]}
        daily={buildResolvedDaily({ endedAt: null, date: TEST_DATE })}
        dateKey={TEST_DATE}
        activityTypesById={new Map([[sleepType.id, sleepType]])}
        projectsById={new Map()}
        paymentLabelsById={new Map()}
        onSelectActivity={() => undefined}
      />,
    );

    // 就寝マーカー（EventMarker の「就寝」ラベル）が表示される
    expect(screen.getByText("就寝")).toBeInTheDocument();
    // 睡眠アクティビティのカード（タイトル）も表示される
    const sleepTitle = screen.getByText("夜の睡眠");
    expect(sleepTitle).toBeInTheDocument();
    expect(sleepTitle.closest('[role="button"]')).not.toBeNull();
  });
});
