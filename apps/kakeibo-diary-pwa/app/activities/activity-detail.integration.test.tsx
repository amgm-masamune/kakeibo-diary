import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import type {
  Activity,
  ActivityId,
  ActivityType,
  ActivityTypeId,
  PaymentLabel,
  PaymentLabelId,
  Project,
  ProjectCategory,
  ProjectCategoryId,
  ProjectId,
} from "@/lib/domain/types";
import ActivityDetailPage from "./[id]/page";

const pushMock = vi.fn();
const backMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    back: backMock,
  }),
  useParams: () => ({ id: "act-1" }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

let testDb: KakeiboDB;

beforeEach(async () => {
  testDb = await setupTestDb();

  const now = "2026-05-27T08:00:00.000Z";

  const type: ActivityType = {
    id: "type-1" as ActivityTypeId,
    name: "食事",
    parentId: null,
    color: "#f00",
    icon: null,
    isSleep: false,
    isPayment: true,
    isUserDefined: true,
  };
  const category: ProjectCategory = {
    id: "cat-1" as ProjectCategoryId,
    name: "趣味",
    parentId: null,
    color: null,
    isUserDefined: true,
  };
  const project: Project = {
    id: "proj-1" as ProjectId,
    title: "旅行",
    body: null,
    parentId: null,
    categoryId: category.id,
    color: "#6BAF92",
    icon: null,
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  };
  const label: PaymentLabel = {
    id: "label-1" as PaymentLabelId,
    name: "現金",
    parentId: null,
    color: null,
    isUserDefined: true,
  };

  const activity: Activity = {
    id: "act-1" as ActivityId,
    title: "朝食",
    body: "メモ本文",
    startedAt: now,
    endedAt: null,
    typeId: type.id,
    importance: "medium",
    parentId: null,
    projectIds: [project.id],
    tagIds: [],
    payments: [
      {
        amount: 1200,
        labelId: label.id,
        paidAt: "2026-05-27",
        appliedFrom: "2026-05-27",
        appliedUntil: "2026-05-27",
      },
    ],
    orderIndex: 0,
    createdAt: now,
    updatedAt: now,
  };

  const child: Activity = {
    id: "act-2" as ActivityId,
    title: "子アクティビティ",
    body: null,
    startedAt: now,
    endedAt: "2026-05-27T09:00:00.000Z",
    typeId: null,
    importance: "low",
    parentId: activity.id,
    projectIds: [],
    tagIds: [],
    payments: [],
    orderIndex: 0,
    createdAt: now,
    updatedAt: now,
  };

  await testDb.activityTypes.add(type);
  await testDb.projectCategories.add(category);
  await testDb.projects.add(project);
  await testDb.paymentLabels.add(label);
  await testDb.activities.bulkAdd([activity, child]);
});

afterEach(async () => {
  await cleanupTestDb(testDb);
  pushMock.mockClear();
  backMock.mockClear();
});

describe("ActivityDetailPage integration", () => {
  it("詳細情報と支払いサマリ、子アクティビティを表示する", async () => {
    render(<ActivityDetailPage />);

    expect(await screen.findByText("朝食")).toBeInTheDocument();
    // ラベル等は activity の後に非同期でロードされるため findBy で待機する
    expect(await screen.findByText("現金")).toBeInTheDocument();
    expect(screen.getByText("食事")).toBeInTheDocument();
    expect(screen.getByText("支払いサマリ")).toBeInTheDocument();
    expect(screen.getAllByText("¥1,200")).not.toHaveLength(0);
    expect(screen.getByText("子アクティビティ")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "完了 (現在時刻でセット)" })).toBeInTheDocument();
  });
});
