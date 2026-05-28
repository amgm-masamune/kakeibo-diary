import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import type {
  Project,
  ProjectCategory,
  ProjectCategoryId,
  ProjectId,
} from "@/lib/domain/types";
import ProjectsPage from "./page";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

let testDb: KakeiboDB;

beforeEach(async () => {
  testDb = await setupTestDb();

  const now = "2026-05-27T08:00:00.000Z";
  const category: ProjectCategory = {
    id: "cat-1" as ProjectCategoryId,
    name: "生活",
    parentId: null,
    color: null,
    isUserDefined: true,
  };
  const activeProject: Project = {
    id: "proj-1" as ProjectId,
    title: "家計簿",
    body: null,
    parentId: null,
    categoryId: category.id,
    color: "#2E8FCB",
    icon: null,
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  };
  const archivedProject: Project = {
    id: "proj-2" as ProjectId,
    title: "旧プロジェクト",
    body: null,
    parentId: null,
    categoryId: null,
    color: "#A67B5B",
    icon: null,
    isArchived: true,
    createdAt: now,
    updatedAt: now,
  };

  await testDb.projectCategories.add(category);
  await testDb.projects.bulkAdd([activeProject, archivedProject]);
});

afterEach(async () => {
  await cleanupTestDb(testDb);
});

describe("ProjectsPage integration", () => {
  it("アクティブプロジェクトとカテゴリを表示し、アーカイブを切り替えられる", async () => {
    render(<ProjectsPage />);

    expect(await screen.findByText("家計簿")).toBeInTheDocument();
    expect(screen.getByText("生活")).toBeInTheDocument();
    expect(screen.queryByText("旧プロジェクト")).not.toBeInTheDocument();

    await userEvent.click(screen.getByLabelText("アーカイブを表示"));
    expect(await screen.findByText("旧プロジェクト")).toBeInTheDocument();
  });
});
