import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import { Timeline } from "@/components/timeline/timeline";
import type {
  ActivityId,
  ActivityTypeId,
  DailyId,
  DailySeparatorId,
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
    startBoundary: { kind: "separator", refId: "sep-1" as DailySeparatorId },
    endBoundary: null,
    createdAt: TEST_DATE + "T00:00:00.000Z",
    updatedAt: TEST_DATE + "T00:00:00.000Z",
    startedAt: `${TEST_DATE}T06:00:00.000Z`,
    endedAt: null,
    startKind: "separator",
    endKind: null,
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
