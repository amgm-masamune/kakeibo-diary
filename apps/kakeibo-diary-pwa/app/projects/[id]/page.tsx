"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { db } from "@/lib/db";
import {
  archiveProjectRecursive,
  listProjects,
} from "@/lib/db/masters";
import { totalInRange, sumAmounts } from "@/lib/domain/payment-aggregation";
import { formatTime, formatYen } from "@/lib/formatters";
import type { Activity, Project } from "@/lib/domain/types";

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [childProjects, setChildProjects] = useState<Project[]>([]);
  const [acts, setActs] = useState<Activity[]>([]);

  async function reload() {
    const p = await db().projects.get(params.id);
    setProject(p ?? null);
    const all = await listProjects(true);
    setChildProjects(all.filter((c) => c.parentId === params.id));
    const matches = await db().activities.toArray();
    setActs(matches.filter((a) => a.projectIds.includes(params.id as never)));
  }

  useEffect(() => {
    reload();
  }, [params.id]);

  if (!project) return <div className="p-4 text-text-tertiary">読み込み中…</div>;

  const total = sumAmounts(acts.flatMap((a) => a.payments));

  return (
    <div className="max-w-md mx-auto pb-24">
      <header className="glass-header sticky top-0 z-30 px-4 py-3 flex items-center gap-2">
        <button onClick={() => router.back()} className="text-accent-600" type="button">戻る</button>
        <h1 className="flex-1 text-heading-md font-semibold truncate">{project.title}</h1>
        <Link href={`/projects/${project.id}/edit`} className="text-accent-600">編集</Link>
      </header>

      <section className="px-4 space-y-3">
        <div className="rounded-md border border-border bg-surface p-3">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-3 h-3 rounded-sm" style={{ background: project.color }} />
            <span className="font-semibold">{project.title}</span>
            {project.isArchived && <span className="text-caption text-text-tertiary">(アーカイブ済み)</span>}
          </div>
          {project.body && <div className="mt-2 text-body-md whitespace-pre-wrap">{project.body}</div>}
        </div>

        <div className="rounded-md border border-border bg-surface p-3">
          <div className="text-body-md font-semibold mb-1">支払いサマリ</div>
          <div className="font-mono-num text-display-lg">{formatYen(total)}</div>
        </div>

        {childProjects.length > 0 && (
          <div>
            <div className="text-caption text-text-secondary mb-1">子プロジェクト</div>
            <ul className="space-y-1.5">
              {childProjects.map((c) => (
                <li key={c.id}>
                  <Link href={`/projects/${c.id}`} className="block rounded-md border border-border bg-surface px-3 py-2 text-body-md">
                    {c.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <div className="text-caption text-text-secondary mb-1">関連アクティビティ ({acts.length})</div>
          <ul className="space-y-1.5">
            {acts.slice(0, 50).map((a) => (
              <li key={a.id}>
                <Link href={`/activities/${a.id}`} className="block rounded-md border border-border bg-surface px-3 py-2 text-body-md">
                  <div className="font-semibold truncate">{a.title}</div>
                  <div className="text-caption text-text-secondary font-mono-num">
                    {a.startedAt.slice(0, 10)} {formatTime(a.startedAt)}
                  </div>
                  {a.body && (
                    <p className="mt-1 text-caption text-text-secondary whitespace-pre-line line-clamp-3">
                      {a.body}
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <button
          type="button"
          onClick={async () => {
            const confirmText = childProjects.length > 0
              ? `${project.title} とその子プロジェクトを${project.isArchived ? "復元" : "アーカイブ"}しますか？`
              : `${project.title} を${project.isArchived ? "復元" : "アーカイブ"}しますか？`;
            if (!confirm(confirmText)) return;
            await archiveProjectRecursive(project.id, !project.isArchived);
            await reload();
          }}
          className="w-full py-2 rounded-md border border-border"
        >
          {project.isArchived ? "アーカイブ解除" : "アーカイブ"}
        </button>
      </section>
    </div>
  );
}
