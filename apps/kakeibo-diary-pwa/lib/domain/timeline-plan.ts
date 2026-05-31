import type { Activity, Project, ProjectId } from "./types";

/**
 * タイムラインの1行。このリストを順に処理して各 kind に対応するコンポーネントをレンダリングする。
 */
export type TimelineNode =
  | { type: "projectHeader"; projectId: ProjectId; items: Activity[] }
  | { type: "activity"; activity: Activity; depth: number; isFirstRoot: boolean; isLastRoot: boolean }
  | { type: "gap"; fromIso: string; toIso: string };

interface BuildOpts {
  /** 同一プロジェクトが連続するブロックに projectHeader ノードを出力するかどうか。 */
  showProjectHeader: boolean;
  /** レンダリング対象のアクティビティ（当日分にフィルター済み）。 */
  activities: Activity[];
  /** ルートアクティビティ間にギャップノードを挿入する最小分数。 */
  gapMinMinutes?: number;
}

/**
 * タイムラインのフラットなレンダリングプランを構築する。
 *
 * - ルートは startedAt でソートされる。
 * - 同じプライマリプロジェクトを共有する連続するルートは、ブロックの先頭に
 *   1つのプロジェクトヘッダーを生成する。
 * - ルート間に顕著な時間ギャップがある場合は "gap" 行として表示し、
 *   記録が空白の時間をユーザーが把握できるようにする。
 * - 子は depth >= 1 で親の直後に配置される。
 */
export function buildTimelinePlan({
  activities,
  showProjectHeader,
  gapMinMinutes = 90,
}: BuildOpts): TimelineNode[] {
  const ids = new Set(activities.map((a) => a.id));
  const roots = activities
    .filter((a) => a.parentId === null || !ids.has(a.parentId))
    .slice()
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));

  const childrenByParent = new Map<string, Activity[]>();
  for (const a of activities) {
    if (a.parentId !== null) {
      const arr = childrenByParent.get(a.parentId) ?? [];
      arr.push(a);
      childrenByParent.set(a.parentId, arr);
    }
  }
  for (const arr of childrenByParent.values()) arr.sort((x, y) => x.orderIndex - y.orderIndex);

  // 子アクティビティを持つルートは、継承だけのヘッダーを抑制するため除外する。
  // 子を持たないルートのみブロックヘッダーを出力する。
  const hasChildren = (r: Activity) => (childrenByParent.get(r.id) ?? []).length > 0;

  type Block = { projectId: ProjectId; start: number; end: number };
  const blocks: Block[] = [];
  let i = 0;
  while (i < roots.length) {
    const r = roots[i];
    const proj = r.projectIds[0];
    if (proj && !hasChildren(r)) {
      // 子のいないルートのみブロックを作る
      let j = i + 1;
      while (j < roots.length && roots[j].projectIds[0] === proj && !hasChildren(roots[j])) j++;
      if (j - i >= 1) blocks.push({ projectId: proj, start: i, end: j });
      i = j;
    } else {
      i++;
    }
  }

  const plan: TimelineNode[] = [];
  let blockIdx = 0;
  let prevEndIso: string | null = null;

  for (let cursor = 0; cursor < roots.length; cursor++) {
    if (showProjectHeader && blockIdx < blocks.length && cursor === blocks[blockIdx].start) {
      const b = blocks[blockIdx++];
      const itemsInBlock: Activity[] = [];
      for (let k = b.start; k < b.end; k++) {
        const r = roots[k];
        itemsInBlock.push(r);
        for (const c of childrenByParent.get(r.id) ?? []) itemsInBlock.push(c);
      }
      plan.push({ type: "projectHeader", projectId: b.projectId, items: itemsInBlock });
    }

    const r = roots[cursor];
    if (prevEndIso) {
      const gapMin = (Date.parse(r.startedAt) - Date.parse(prevEndIso)) / 60000;
      if (gapMin >= gapMinMinutes) {
        plan.push({ type: "gap", fromIso: prevEndIso, toIso: r.startedAt });
      }
    }
    plan.push({
      type: "activity",
      activity: r,
      depth: 0,
      isFirstRoot: cursor === 0,
      isLastRoot: cursor === roots.length - 1,
    });
    pushChildren(r, 1);
    prevEndIso = r.endedAt;
  }

  return plan;

  function pushChildren(parent: Activity, depth: number): void {
    for (const c of childrenByParent.get(parent.id) ?? []) {
      // 子が直接プロジェクトを持ち、かつ親のプロジェクトと異なる場合はヘッダーを出力する（TC-PRJ-05）
      if (showProjectHeader && c.projectIds[0] && c.projectIds[0] !== parent.projectIds[0]) {
        plan.push({
          type: "projectHeader",
          projectId: c.projectIds[0] as ProjectId,
          items: [c],
        });
      }
      plan.push({ type: "activity", activity: c, depth, isFirstRoot: false, isLastRoot: false });
      pushChildren(c, depth + 1);
    }
  }
}

export function primaryProject(a: Activity, projectsById: Map<string, Project>): Project | undefined {
  const id = a.projectIds[0];
  return id ? projectsById.get(id) : undefined;
}
