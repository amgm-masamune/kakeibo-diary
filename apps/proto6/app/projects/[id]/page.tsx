"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { Header } from "@/components/common/Header";
import { Button } from "@/components/common/Button";
import { PaymentBar } from "@/components/common/PaymentBar";
import { TimelineView } from "@/components/timeline/TimelineView";
import { ActivityDrawer } from "@/components/drawer/ActivityDrawer";
import { ymdString, startOfDayJST, weekdayJP } from "@/lib/formatters";

export default function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const projects = useAppStore((s) => s.projects);
  const activities = useAppStore((s) => s.activities);
  const types = useAppStore((s) => s.activityTypes);
  const tags = useAppStore((s) => s.tags);
  const categories = useAppStore((s) => s.categories);
  const archiveProject = useAppStore((s) => s.archiveProject);
  const deleteProject = useAppStore((s) => s.deleteProject);
  const completeActivity = useAppStore((s) => s.completeActivity);
  const moveActivityIndent = useAppStore((s) => s.moveActivityIndent);

  const [drawerId, setDrawerId] = useState<string | null>(null);
  const [showChildren, setShowChildren] = useState(true);

  const project = projects.find((p) => p.id === id);

  // All descendant project ids
  const descendantIds = useMemo(() => {
    const set = new Set<string>([id]);
    const visit = (pid: string) => {
      projects
        .filter((p) => p.parentId === pid)
        .forEach((p) => {
          set.add(p.id);
          visit(p.id);
        });
    };
    visit(id);
    return set;
  }, [projects, id]);

  // Related activities (this project + descendants)
  const relatedActs = useMemo(
    () =>
      activities
        .filter((a) => a.projectIds.some((pid) => descendantIds.has(pid)))
        .sort(
          (a, b) =>
            new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
        ),
    [activities, descendantIds]
  );

  const allPayments = useMemo(
    () => relatedActs.flatMap((a) => a.payments),
    [relatedActs]
  );

  // Group activities by date for sub-timeline render
  const actsByDate = useMemo(() => {
    const map = new Map<string, typeof relatedActs>();
    relatedActs.forEach((a) => {
      const k = ymdString(a.startedAt);
      const list = map.get(k) ?? [];
      list.push(a);
      map.set(k, list);
    });
    return map;
  }, [relatedActs]);

  if (!project) {
    return (
      <>
        <Header title="プロジェクト" back />
        <p className="px-3 py-10 text-center text-text-secondary">
          見つかりませんでした。
        </p>
      </>
    );
  }

  const category = project.categoryId
    ? categories.find((c) => c.id === project.categoryId)
    : null;
  const children = projects.filter((p) => p.parentId === project.id);

  return (
    <>
      <Header
        title="プロジェクト"
        back
        right={
          <Link
            href={`/projects/${id}/edit`}
            className="rounded-md px-2 py-1 text-[13px] font-medium text-accent-600 hover:bg-accent-50"
          >
            編集
          </Link>
        }
      />
      <div className="mx-auto max-w-[680px] space-y-4 px-3 py-3">
        {/* Header card */}
        <section className="overflow-hidden rounded-md border border-border bg-surface shadow-sm">
          <div
            className="h-2"
            style={{
              background: `linear-gradient(90deg, ${project.color} 0%, ${project.color}55 100%)`,
            }}
          />
          <div className="p-4">
            <div className="flex items-center gap-3">
              <span
                className="flex h-12 w-12 flex-none items-center justify-center rounded-lg text-2xl text-white shadow-md"
                style={{ backgroundColor: project.color }}
              >
                {project.icon ?? "■"}
              </span>
              <div className="min-w-0 flex-1">
                <h1 className="truncate font-display text-[22px] font-bold">
                  {project.title}
                </h1>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-text-secondary">
                  {category && (
                    <span className="rounded-pill bg-bg/60 px-2 py-px">
                      {category.name}
                    </span>
                  )}
                  {project.isArchived && (
                    <span className="rounded-pill bg-border px-2 py-px text-text-tertiary">
                      archived
                    </span>
                  )}
                </div>
              </div>
            </div>
            {project.body && (
              <p className="mt-3 whitespace-pre-wrap text-[14px] leading-relaxed text-text-primary">
                {project.body}
              </p>
            )}
            <div className="mt-4 flex gap-2">
              <Button variant="secondary">
                <Link href={`/projects/${id}/edit`}>編集</Link>
              </Button>
              <Button
                variant="ghost"
                onClick={() => archiveProject(id, !project.isArchived)}
              >
                {project.isArchived ? "アーカイブ解除" : "アーカイブ"}
              </Button>
              <div className="flex-1" />
              <Button
                variant="danger"
                onClick={() => {
                  if (confirm("削除しますか？")) {
                    deleteProject(id);
                    router.back();
                  }
                }}
              >
                削除
              </Button>
            </div>
          </div>
        </section>

        {/* Payment summary */}
        <section className="rounded-md border border-border bg-surface p-4 shadow-sm">
          <h2 className="mb-2 font-display text-[16px] font-semibold">
            支払いサマリ
          </h2>
          <PaymentBar payments={allPayments} />
        </section>

        {/* Child projects */}
        {children.length > 0 && (
          <section className="rounded-md border border-border bg-surface p-4 shadow-sm">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-[16px] font-semibold">
                子プロジェクト ({children.length})
              </h2>
              <button
                onClick={() => setShowChildren((v) => !v)}
                className="text-[12px] text-text-secondary hover:text-accent-600"
              >
                {showChildren ? "▾" : "▸"}
              </button>
            </div>
            {showChildren && (
              <ul className="space-y-1.5">
                {children.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/projects/${c.id}`}
                      className="flex items-center gap-2 rounded-md border border-border bg-bg/40 px-3 py-2 hover:border-accent-300"
                    >
                      <span
                        className="flex h-7 w-7 flex-none items-center justify-center rounded-md text-white"
                        style={{ backgroundColor: c.color }}
                      >
                        {c.icon ?? "■"}
                      </span>
                      <span className="flex-1 text-[13px] font-medium">
                        {c.title}
                      </span>
                      <span className="text-text-tertiary">›</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3">
              <Button variant="ghost" size="sm">
                <Link href={`/projects/new?parent=${id}`}>＋ 子プロジェクト追加</Link>
              </Button>
            </div>
          </section>
        )}

        {/* Related timeline grouped by date */}
        <section className="rounded-md border border-border bg-surface p-4 shadow-sm">
          <h2 className="mb-3 font-display text-[16px] font-semibold">
            紐づくアクティビティ ({relatedActs.length})
          </h2>
          {relatedActs.length === 0 ? (
            <p className="text-[13px] text-text-tertiary">なし</p>
          ) : (
            <div className="space-y-4">
              {Array.from(actsByDate.entries()).map(([ymd, list]) => {
                const dd = startOfDayJST(ymd);
                return (
                  <div key={ymd}>
                    <Link
                      href={`/daily/${ymd}`}
                      className="mb-2 inline-flex items-center gap-1 rounded-pill bg-bg/60 px-2.5 py-0.5 text-[11px] font-medium text-text-secondary hover:bg-accent-50 hover:text-accent-600"
                    >
                      📅 {dd.getFullYear()}/{dd.getMonth() + 1}/{dd.getDate()} ({weekdayJP(`${ymd}T12:00:00+09:00`)})
                    </Link>
                    <TimelineView
                      activities={list}
                      activityTypes={types}
                      projects={projects}
                      tags={tags}
                      onOpenDrawer={(aid) => setDrawerId(aid)}
                      onAddNext={(aid) =>
                        router.push(`/activities/new?prev=${aid}`)
                      }
                      onAddChild={(aid) =>
                        router.push(`/activities/new?parent=${aid}`)
                      }
                      onIndentIn={(aid) => moveActivityIndent(aid, "in")}
                      onIndentOut={(aid) => moveActivityIndent(aid, "out")}
                      onComplete={(aid) =>
                        completeActivity(aid, new Date().toISOString())
                      }
                    />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <ActivityDrawer
        open={drawerId !== null}
        activity={activities.find((a) => a.id === drawerId) ?? null}
        activityTypes={types}
        projects={projects}
        tags={tags}
        onClose={() => setDrawerId(null)}
        onComplete={(aid, end) => {
          completeActivity(aid, end);
          setDrawerId(null);
        }}
      />
    </>
  );
}
