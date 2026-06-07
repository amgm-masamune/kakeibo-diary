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
 * - 各アクティビティの直前に直接プロジェクト先頭（`projectIds[0]`）を見出しとして出す。
 *   連続して同じプロジェクトを直接指定するアクティビティが続く場合は見出しを1つにまとめる（TC-PRJ-08）。
 *   継承のみ（`projectIds` が空）のアクティビティには見出しを出さない（TC-PRJ-07）。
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

  const plan: TimelineNode[] = [];
  let prevEndIso: string | null = null;
  /** 直前に出力したプロジェクト見出しの projectId（連続抑止用） */
  let lastHeaderProjectId: ProjectId | null = null;

  for (let cursor = 0; cursor < roots.length; cursor++) {
    const r = roots[cursor];

    // gap 挿入
    if (prevEndIso) {
      const gapMin = (Date.parse(r.startedAt) - Date.parse(prevEndIso)) / 60000;
      if (gapMin >= gapMinMinutes) {
        plan.push({ type: "gap", fromIso: prevEndIso, toIso: r.startedAt });
        // gap をまたいだら見出しをリセット
        lastHeaderProjectId = null;
      }
    }

    lastHeaderProjectId = pushActivityWithHeader(
      r,
      0,
      cursor === 0,
      cursor === roots.length - 1,
      lastHeaderProjectId,
    );
    prevEndIso = r.endedAt;
  }

  return plan;

  /**
   * アクティビティを必要に応じて見出しと共に plan に追加し、
   * 更新後の lastHeaderProjectId を返す。
   */
  function pushActivityWithHeader(
    activity: Activity,
    depth: number,
    isFirstRoot: boolean,
    isLastRoot: boolean,
    currentLastHeader: ProjectId | null,
  ): ProjectId | null {
    let nextLastHeader = currentLastHeader;

    if (showProjectHeader) {
      const directProject = activity.projectIds[0] as ProjectId | undefined;
      if (directProject && directProject !== currentLastHeader) {
        // 直前と異なるプロジェクト → 見出しを追加（TC-PRJ-03, 04, 05）
        plan.push({ type: "projectHeader", projectId: directProject, items: [activity] });
        nextLastHeader = directProject;
      } else if (!directProject) {
        // 直接プロジェクトなし（継承のみ）→ 見出しを出さない（TC-PRJ-07）
        // 見出しリセットはしない（直前の見出しを引き継ぐ）
      }
    }

    plan.push({ type: "activity", activity, depth, isFirstRoot, isLastRoot });

    // 子を再帰処理（深さ優先）
    for (const c of childrenByParent.get(activity.id) ?? []) {
      nextLastHeader = pushActivityWithHeader(c, depth + 1, false, false, nextLastHeader);
    }

    return nextLastHeader;
  }
}

export function primaryProject(a: Activity, projectsById: Map<string, Project>): Project | undefined {
  const id = a.projectIds[0];
  return id ? projectsById.get(id) : undefined;
}
