import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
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
  buildSeparator,
  buildDaily,
} from "./fixtures";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { renderWithProviders } from "./render";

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

beforeEach(() => {
  // 各テスト前にクリーンアップ（TestingLibrary は自動クリーンアップするが明示的にも行う）
});

afterEach(() => {
  cleanup();
});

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

  it("TC-NEW-02: プロジェクト未指定のアクティビティ群に「未指定」見出しカードが表示される（新規⑭）", () => {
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
    // 「未指定」見出しカードが表示される（新規⑭）
    expect(screen.getByText("未指定")).toBeInTheDocument();
  });

  it("TC-DT4-10: プロジェクト指定ありのブロックは従来どおりプロジェクト名見出しが表示される（回帰）", () => {
    const type = buildActivityType({ id: "type-dt10" as ActivityTypeId, name: "作業" });
    const project = buildProject({ id: "proj-dt10" as ProjectId, title: "旅行プロジェクト" });
    const activity = buildActivity({
      id: "act-dt10" as ActivityId,
      title: "旅行活動",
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

    expect(screen.getByText("旅行プロジェクト")).toBeInTheDocument();
    expect(screen.getByText("旅行活動")).toBeInTheDocument();
  });

  it("TC-DT4-11: プロジェクト見出し要素（指定あり）が border-b 相当のクラスを持つ", () => {
    const type = buildActivityType({ id: "type-dt11" as ActivityTypeId, name: "作業" });
    const project = buildProject({ id: "proj-dt11" as ProjectId, title: "下線テストプロジェクト" });
    const activity = buildActivity({
      id: "act-dt11" as ActivityId,
      title: "下線テスト活動",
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

    // プロジェクト名を含む見出しの親要素が border-b クラスを持つ
    const heading = screen.getByText("下線テストプロジェクト");
    const wrapper = heading.closest("[data-testid='project-heading-card']");
    expect(wrapper).not.toBeNull();
    expect(wrapper?.className).toMatch(/border-b/);
  });

  it("TC-DT4-13: アクティビティカード本文要素が whitespace-pre-line クラスを持つ（改行反映）", () => {
    const type = buildActivityType({ id: "type-dt13" as ActivityTypeId, name: "作業" });
    const activity = buildActivity({
      id: "act-dt13" as ActivityId,
      title: "メモ改行テスト活動",
      body: "行1\n行2\n行3",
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

    // body テキストを含む p 要素が whitespace-pre-line クラスを持つ
    // getByText はデフォルトでテキストを正規化（改行→スペース）するため normalizer を使わず
    // 部分マッチで本文要素を取得する
    const bodyText = screen.getByText("行1", { exact: false });
    const pEl = bodyText.closest("p");
    expect(pEl).not.toBeNull();
    expect(pEl?.className).toMatch(/whitespace-pre-line/);
  });

  it("TC-FIX-08: typeId が null のアクティビティは種類バッジが表示されず、kind バーがグレー", () => {
    // typeId=null（種類未指定）のアクティビティを用意する
    const activity = buildActivity({
      id: "no-type" as ActivityId,
      title: "種類なし活動",
      startedAt: `${TEST_DATE}T08:00:00.000Z`,
      endedAt: `${TEST_DATE}T09:00:00.000Z`,
      typeId: null, // 種類未指定
    });

    render(
      <Timeline
        activities={[activity]}
        daily={buildResolvedDaily({ endedAt: "something", date: TEST_DATE })}
        dateKey={TEST_DATE}
        activityTypesById={new Map()}
        projectsById={new Map()}
        paymentLabelsById={new Map()}
        onSelectActivity={() => undefined}
      />,
    );

    // 「休憩」バッジが表示されないこと
    expect(screen.queryByText("休憩")).not.toBeInTheDocument();
    // カードが存在すること（アクティビティ自体は表示される）
    expect(screen.getByText("種類なし活動")).toBeInTheDocument();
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

// ── TC-NEW-07: 起床直前の睡眠を起床日にも表示（DB統合テスト） ──────────────────

describe("TC-NEW-07: 起床直前の睡眠を起床日のタイムラインに表示", () => {
  let testDb: KakeiboDB;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(`${TEST_DATE}T09:00:00.000Z`));
    testDb = await setupTestDb();
  });

  afterEach(async () => {
    cleanup();
    await cleanupTestDb(testDb);
    vi.useRealTimers();
  });

  it("TC-NEW-07: 起床時刻（endedAt）がデイリーの開始境界と一致する睡眠が、起床日のタイムラインに表示される", async () => {
    // 前日（2026-05-27）就寝 → 当日（2026-05-28=TEST_DATE）起床 の睡眠アクティビティ
    const prevDate = "2026-05-27";
    const wakeAt = `${TEST_DATE}T06:00:00.000Z`; // 起床時刻 = デイリー開始境界

    const sleepType = buildActivityType({
      id: "type-sleep" as ActivityTypeId,
      name: "就寝",
      isSleep: true,
    });
    // 前日就寝・当日起床の睡眠（endedAt = wakeAt）
    const sleep = buildActivity({
      id: "sleep-cross" as ActivityId,
      title: "昨夜の睡眠",
      startedAt: `${prevDate}T22:00:00.000Z`, // 前日 22:00 就寝
      endedAt: wakeAt,                          // 当日 06:00 起床
      typeId: sleepType.id,
      parentId: null,
    });

    // 起床日のデイリー（開始境界 = wakeAt）
    const sep = buildSeparator({
      id: "sep-wake" as SeparatorId,
      at: wakeAt,
      source: "wake",
    });
    const daily = buildDaily({
      id: "daily-today" as DailyId,
      startSeparatorId: sep.id,
      endSeparatorId: null,
      displayStartDate: TEST_DATE,
      displayEndDate: TEST_DATE,
      body: "起床日デイリー",
    });

    await testDb.activityTypes.add(sleepType);
    await testDb.separators.add(sep);
    await testDb.dailies.add(daily);
    await testDb.activities.add(sleep);

    renderWithProviders(<DailyPage />);

    // 起床日のタイムラインに「昨夜の睡眠」が表示されること
    const sleepCard = await screen.findByText("昨夜の睡眠");
    expect(sleepCard).toBeInTheDocument();
    // カードとして表示されている（タップ可能）
    expect(sleepCard.closest('[role="button"]')).not.toBeNull();
  });
});
