import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { renderWithProviders } from "./render";
import { buildActivity, buildProject, seedDailyWithSleep } from "./fixtures";
import type { ActivityId, ProjectId } from "@/lib/domain/types";

let testDb: KakeiboDB;

beforeEach(async () => {
  testDb = await setupTestDb();
});

afterEach(async () => {
  await cleanupTestDb(testDb);
});

describe("Project suggest integration", () => {
  it("TC-SUG-01: プロジェクト選択に1行分のサジェストが常時表示される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByText("サジェスト")).toBeInTheDocument();
  });

  it("TC-SUG-02: プロジェクト名入力でサジェストが更新される", async () => {
    await seedDailyWithSleep(testDb);

    const project = buildProject({ id: "proj-1" as ProjectId, title: "旅行" });
    await testDb.projects.add(project);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));
    await userEvent.type(await screen.findByLabelText("プロジェクト検索"), "旅");

    expect(await screen.findByText("旅行")).toBeInTheDocument();
  });

  it("TC-SUG-03: 未入力時は最近使ったプロジェクトが表示される", async () => {
    await seedDailyWithSleep(testDb);

    const project = buildProject({ id: "proj-1" as ProjectId, title: "旅行" });
    const activity = buildActivity({ id: "act-1" as ActivityId, projectIds: [project.id] });

    await testDb.projects.add(project);
    await testDb.activities.add(activity);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByRole("button", { name: "記録を追加" }));

    expect(await screen.findByText("旅行")).toBeInTheDocument();
  });
});
