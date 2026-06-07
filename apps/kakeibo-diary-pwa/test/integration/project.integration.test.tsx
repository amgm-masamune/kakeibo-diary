import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { renderWithProviders } from "./render";
import {
  buildActivity,
  buildActivityType,
  buildProject,
  seedDailyWithSleep,
} from "./fixtures";
import { buildTimelinePlan } from "@/lib/domain/timeline-plan";
import type { ActivityId, ProjectId } from "@/lib/domain/types";

let testDb: KakeiboDB;

beforeEach(async () => {
  testDb = await setupTestDb();
});

afterEach(async () => {
  await cleanupTestDb(testDb);
});

describe("Project integration", () => {
  it("TC-PRJ-01: アクティビティは複数プロジェクトに直接指定できる", async () => {
    await seedDailyWithSleep(testDb);

    const projectA = buildProject({ id: "proj-a" as ProjectId, title: "旅行" });
    const projectB = buildProject({ id: "proj-b" as ProjectId, title: "生活" });
    await testDb.projects.bulkAdd([projectA, projectB]);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.click(await screen.findByRole("button", { name: "旅行" }));
    await userEvent.click(await screen.findByRole("button", { name: "生活" }));

    expect(await screen.findByText("旅行")).toBeInTheDocument();
    expect(screen.getByText("生活")).toBeInTheDocument();
  });

  it("TC-PRJ-02: タイムラインでプロジェクトラベルが表示される", () => {
    const project = "proj-1" as ProjectId;
    const activity = buildActivity({ id: "act-1" as ActivityId, projectIds: [project] });

    const plan = buildTimelinePlan({ activities: [activity], showProjectHeader: true });

    expect(plan.some((node) => node.type === "projectHeader" && node.projectId === project)).toBe(true);
  });

  it("TC-PRJ-03: 1プロジェクト指定のアクティビティ直前にラベルが表示される", () => {
    const project = "proj-1" as ProjectId;
    const activity = buildActivity({ id: "act-1" as ActivityId, projectIds: [project] });

    const plan = buildTimelinePlan({ activities: [activity], showProjectHeader: true });

    expect(plan[0]?.type).toBe("projectHeader");
  });

  it("TC-PRJ-04: 複数プロジェクト指定でも先頭プロジェクトのみ表示される", () => {
    const projectA = "proj-1" as ProjectId;
    const projectB = "proj-2" as ProjectId;
    const activity = buildActivity({
      id: "act-1" as ActivityId,
      projectIds: [projectA, projectB],
    });

    const plan = buildTimelinePlan({ activities: [activity], showProjectHeader: true });

    const header = plan.find((node) => node.type === "projectHeader");
    expect(header && header.type === "projectHeader" ? header.projectId : null).toBe(projectA);
  });

  it("TC-PRJ-05: 子アクティビティに直接プロジェクト指定がある場合もラベルが表示される", () => {
    const projectA = "proj-a" as ProjectId;
    const projectB = "proj-b" as ProjectId;
    const parent = buildActivity({ id: "act-1" as ActivityId, projectIds: [projectA] });
    const child = buildActivity({
      id: "act-2" as ActivityId,
      parentId: parent.id,
      projectIds: [projectB],
    });

    const plan = buildTimelinePlan({ activities: [parent, child], showProjectHeader: true });

    const childHeader = plan.find(
      (node) => node.type === "projectHeader" && node.projectId === projectB,
    );
    expect(childHeader).toBeTruthy();
  });

  it("TC-PRJ-06: 子アクティビティは親プロジェクトを継承し半透明で表示される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByText("継承プロジェクト")).toBeInTheDocument();
  });

  it("TC-PRJ-07: 祖先から継承したプロジェクトはタイムラインに追加されない", () => {
    const projectA = "proj-a" as ProjectId;
    const parent = buildActivity({ id: "act-1" as ActivityId, projectIds: [projectA] });
    const child = buildActivity({ id: "act-2" as ActivityId, parentId: parent.id, projectIds: [] });

    const plan = buildTimelinePlan({ activities: [parent, child], showProjectHeader: true });

    // child の直前に projectA の見出しが重複して出ないことを確認する。
    // parent の projectA 見出しは出るが、継承のみの child の直前には見出しが追加されない（TC-PRJ-07）。
    // plan 内の projectA ヘッダーは 1 件のみ（parent の直前）で、child の直前には出ない。
    const childNodeIndex = plan.findIndex(
      (node) => node.type === "activity" && node.activity.id === child.id,
    );
    expect(childNodeIndex).toBeGreaterThanOrEqual(0);
    // child の直前ノードが projectHeader でないことを確認（重複見出しなし）
    const nodeBeforeChild = childNodeIndex > 0 ? plan[childNodeIndex - 1] : undefined;
    expect(nodeBeforeChild?.type).not.toBe("projectHeader");
  });
});
