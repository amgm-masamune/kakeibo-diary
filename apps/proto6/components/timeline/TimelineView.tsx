"use client";

import { useMemo } from "react";
import type {
  Activity,
  ActivityType,
  Project,
  Tag,
} from "@/lib/types";
import { ActivityCard } from "./ActivityCard";
import { ProjectHeaderCard } from "./ProjectHeaderCard";
import { formatTime } from "@/lib/formatters";

interface Props {
  activities: Activity[];          // already filtered to scope
  activityTypes: ActivityType[];
  projects: Project[];
  tags: Tag[];
  onOpenDrawer: (id: string) => void;
  onAddNext: (id: string) => void;
  onAddChild: (id: string) => void;
  onIndentIn: (id: string) => void;
  onIndentOut: (id: string) => void;
  onComplete: (id: string) => void;
  onProjectAddChild?: (projectId: string) => void;
}

interface Node {
  activity: Activity;
  depth: number;
  childrenCount: number;
}

function effectiveProjectIds(
  act: Activity,
  byId: Map<string, Activity>
): string[] {
  if (act.projectIds.length > 0) return act.projectIds;
  let cur: Activity | undefined = act.parentId ? byId.get(act.parentId) : undefined;
  while (cur) {
    if (cur.projectIds.length > 0) return cur.projectIds;
    cur = cur.parentId ? byId.get(cur.parentId) : undefined;
  }
  return [];
}

export function TimelineView({
  activities,
  activityTypes,
  projects,
  tags,
  onOpenDrawer,
  onAddNext,
  onAddChild,
  onIndentIn,
  onIndentOut,
  onComplete,
  onProjectAddChild,
}: Props) {
  const { nodes, byId } = useMemo(() => {
    const byId = new Map<string, Activity>();
    activities.forEach((a) => byId.set(a.id, a));

    // Build hierarchical traversal sorted by startedAt
    const childrenOf = new Map<string | null, Activity[]>();
    activities.forEach((a) => {
      const key = a.parentId ?? null;
      const list = childrenOf.get(key) ?? [];
      list.push(a);
      childrenOf.set(key, list);
    });
    for (const list of childrenOf.values()) {
      list.sort(
        (a, b) =>
          new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
      );
    }

    const out: Node[] = [];
    const visit = (parentId: string | null, depth: number) => {
      const list = childrenOf.get(parentId) ?? [];
      list.forEach((a) => {
        const kids = childrenOf.get(a.id) ?? [];
        out.push({ activity: a, depth, childrenCount: kids.length });
        visit(a.id, depth + 1);
      });
    };
    // Roots: those whose parent is not in scope or is null
    const inScope = new Set(activities.map((a) => a.id));
    const roots = activities
      .filter((a) => !a.parentId || !inScope.has(a.parentId))
      .sort(
        (a, b) =>
          new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
      );
    roots.forEach((r) => {
      const kids = childrenOf.get(r.id) ?? [];
      out.push({ activity: r, depth: 0, childrenCount: kids.length });
      visit(r.id, 1);
    });

    return { nodes: out, byId };
  }, [activities]);

  const typeById = useMemo(() => {
    const m = new Map<string, ActivityType>();
    activityTypes.forEach((t) => m.set(t.id, t));
    return m;
  }, [activityTypes]);

  if (nodes.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border bg-white/40 p-6 text-center text-[13px] text-text-secondary">
        この期間のアクティビティはまだありません。
      </div>
    );
  }

  return (
    <div className="relative">
      {/* timeline rail */}
      <ol className="space-y-2">
        {nodes.map((node, idx) => {
          const a = node.activity;
          const t = a.typeId ? typeById.get(a.typeId) : undefined;
          const prev = nodes[idx - 1];
          const showHourMark =
            !prev ||
            new Date(prev.activity.startedAt).getHours() !==
              new Date(a.startedAt).getHours();
          const eff = effectiveProjectIds(a, byId);

          // Project header — show if this activity directly assigns to a project
          // that is NOT in its parent's effective projects.
          let projectHeader: Project | null = null;
          if (a.projectIds.length > 0 && a.parentId) {
            const parentEff = effectiveProjectIds(byId.get(a.parentId)!, byId);
            const newProj = a.projectIds.find((id) => !parentEff.includes(id));
            if (newProj) {
              projectHeader = projects.find((p) => p.id === newProj) ?? null;
            }
          } else if (a.projectIds.length > 0 && !a.parentId) {
            projectHeader = projects.find((p) => p.id === a.projectIds[0]) ?? null;
          }

          return (
            <li key={a.id} className="relative flex gap-2">
              {/* Time axis */}
              <div className="w-12 flex-none pt-2 text-right">
                {showHourMark ? (
                  <span className="font-mono-num text-[11px] font-semibold text-text-tertiary">
                    {formatTime(a.startedAt).slice(0, 2)}:00
                  </span>
                ) : (
                  <span className="font-mono-num text-[10px] text-text-tertiary/70">
                    {formatTime(a.startedAt)}
                  </span>
                )}
              </div>

              {/* Indent rails */}
              <div className="relative flex-1">
                {/* Indent guides */}
                <div className="absolute inset-y-0 left-0 flex">
                  {Array.from({ length: node.depth }).map((_, i) => (
                    <span
                      key={i}
                      className="ml-2 mr-1 block w-0 border-l border-dashed border-border"
                    />
                  ))}
                </div>
                <div
                  style={{
                    paddingLeft: `${node.depth * 12}px`,
                  }}
                  className="space-y-1.5"
                >
                  {projectHeader && (
                    <ProjectHeaderCard
                      project={projectHeader}
                      firstAt={a.startedAt}
                      lastAt={a.endedAt ?? a.startedAt}
                      totalPay={0}
                      onAddChild={() => onProjectAddChild?.(projectHeader!.id)}
                    />
                  )}
                  <ActivityCard
                    activity={a}
                    type={t}
                    projects={projects}
                    tags={tags}
                    effectiveProjectIds={eff}
                    hasChildren={node.childrenCount > 0}
                    onOpen={onOpenDrawer}
                    onNext={onAddNext}
                    onChild={onAddChild}
                    onIndentIn={onIndentIn}
                    onIndentOut={onIndentOut}
                    onComplete={onComplete}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
