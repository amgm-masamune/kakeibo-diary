"use client";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db } from "@/lib/db";

export default function ProjectsPage() {
  const [showArchived, setShowArchived] = useState(false);
  const all = useLiveQuery(() => db().projects.orderBy("title").toArray(), []) ?? [];
  const cats = useLiveQuery(() => db().projectCategories.toArray(), []) ?? [];
  const catsById = new Map(cats.map((c) => [c.id, c]));
  const projects = showArchived ? all : all.filter((p) => !p.isArchived);

  return (
    <div className="max-w-md mx-auto pb-24">
      <header className="glass-header sticky top-0 z-30 px-4 py-3 flex items-center gap-2">
        <h1 className="flex-1 text-heading-md font-semibold">プロジェクト</h1>
        <Link href="/projects/new" className="text-accent-600">＋ 新規</Link>
      </header>
      <div className="px-4">
        <label className="flex items-center gap-2 text-caption text-text-secondary mb-3">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          アーカイブを表示
        </label>
        <ul className="space-y-2">
          {projects.map((p) => (
            <li key={p.id}>
              <Link
                href={`/projects/${p.id}`}
                className="flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2.5"
              >
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: p.color }} />
                <span className="flex-1">
                  <span className="font-semibold">{p.title}</span>
                  {p.isArchived && <span className="ml-2 text-caption text-text-tertiary">(アーカイブ済み)</span>}
                  {p.categoryId && (
                    <span className="ml-2 text-caption text-text-secondary">
                      {catsById.get(p.categoryId)?.name}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          ))}
          {projects.length === 0 && <li className="text-text-tertiary text-center py-8">プロジェクトはまだありません</li>}
        </ul>
      </div>
    </div>
  );
}
