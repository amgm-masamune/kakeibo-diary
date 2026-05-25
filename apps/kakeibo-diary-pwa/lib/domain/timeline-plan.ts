import type { Activity, Project, ProjectId } from "./types";

/**
 * One row in the timeline. The composer iterates this list and renders
 * a component per kind.
 */
export type TimelineNode =
  | { type: "projectHeader"; projectId: ProjectId; items: Activity[] }
  | { type: "activity"; activity: Activity; depth: number; isFirstRoot: boolean; isLastRoot: boolean }
  | { type: "gap"; fromIso: string; toIso: string };

interface BuildOpts {
  /** Whether to emit projectHeader nodes for blocks of adjacent same-project activities. */
  showProjectHeader: boolean;
  /** Activities to render (already filtered to the day). */
  activities: Activity[];
  /** Min minutes between root activities to emit a gap node. */
  gapMinMinutes?: number;
}

/**
 * Build a flat, depth-aware rendering plan for the timeline.
 *
 * - Roots are sorted by startedAt.
 * - Consecutive roots that share the *same* primary project produce one
 *   project header at the top of the block.
 * - A noticeable wall-clock gap between two roots is surfaced as a "gap" row
 *   so the user can spot dead time.
 * - Children are placed immediately after their parent with depth >= 1.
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

  // Locate consecutive same-project blocks (only when primary project matches).
  type Block = { projectId: ProjectId; start: number; end: number };
  const blocks: Block[] = [];
  let i = 0;
  while (i < roots.length) {
    const proj = roots[i].projectIds[0];
    if (proj) {
      let j = i + 1;
      while (j < roots.length && roots[j].projectIds[0] === proj) j++;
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
      plan.push({ type: "activity", activity: c, depth, isFirstRoot: false, isLastRoot: false });
      pushChildren(c, depth + 1);
    }
  }
}

export function primaryProject(a: Activity, projectsById: Map<string, Project>): Project | undefined {
  const id = a.projectIds[0];
  return id ? projectsById.get(id) : undefined;
}
