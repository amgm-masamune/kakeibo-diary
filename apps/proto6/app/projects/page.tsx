"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useAppStore } from "@/lib/store";
import { Header } from "@/components/common/Header";
import clsx from "clsx";

export default function ProjectsPage() {
  const projects = useAppStore((s) => s.projects);
  const categories = useAppStore((s) => s.categories);
  const activities = useAppStore((s) => s.activities);

  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const filtered = useMemo(
    () =>
      projects
        .filter((p) => showArchived || !p.isArchived)
        .filter((p) => !categoryFilter || p.categoryId === categoryFilter),
    [projects, categoryFilter, showArchived]
  );

  // Build hierarchical tree
  const tree = useMemo(() => {
    const byParent = new Map<string | null, typeof projects>();
    filtered.forEach((p) => {
      const k = p.parentId ?? null;
      const list = byParent.get(k) ?? [];
      list.push(p);
      byParent.set(k, list);
    });
    return byParent;
  }, [filtered]);

  // Activity count per project
  const activityCounts = useMemo(() => {
    const map = new Map<string, number>();
    activities.forEach((a) =>
      a.projectIds.forEach((pid) => map.set(pid, (map.get(pid) ?? 0) + 1))
    );
    return map;
  }, [activities]);

  // Total payments per project
  const paymentsByProject = useMemo(() => {
    const map = new Map<string, number>();
    activities.forEach((a) => {
      const total = a.payments.reduce((s, p) => s + p.amount, 0);
      a.projectIds.forEach((pid) =>
        map.set(pid, (map.get(pid) ?? 0) + total)
      );
    });
    return map;
  }, [activities]);

  const renderTree = (parentId: string | null, depth = 0) => {
    const list = tree.get(parentId) ?? [];
    if (list.length === 0) return null;
    return (
      <ul className={depth === 0 ? "space-y-2" : "space-y-1"}>
        {list.map((p) => {
          const cat = categories.find((c) => c.id === p.categoryId);
          const cnt = activityCounts.get(p.id) ?? 0;
          const pay = paymentsByProject.get(p.id) ?? 0;
          return (
            <li key={p.id}>
              <Link
                href={`/projects/${p.id}`}
                className="block rounded-md border border-border bg-surface shadow-sm transition-shadow hover:shadow-md"
              >
                <div
                  className="h-1 rounded-t-md"
                  style={{
                    background: `linear-gradient(90deg, ${p.color} 0%, ${p.color}55 100%)`,
                  }}
                />
                <div
                  className="flex items-center gap-3 px-3 py-2.5"
                  style={{ paddingLeft: depth * 16 + 12 }}
                >
                  <span
                    className="flex h-9 w-9 flex-none items-center justify-center rounded-md text-white"
                    style={{ backgroundColor: p.color }}
                  >
                    <span>{p.icon ?? "■"}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[14px] font-semibold text-text-primary">
                        {p.title}
                      </span>
                      {p.isArchived && (
                        <span className="rounded-pill bg-border px-1.5 py-px text-[10px] text-text-tertiary">
                          archived
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-text-secondary">
                      {cat && <span>{cat.name}</span>}
                      <span className="text-text-tertiary">·</span>
                      <span>{cnt} 件</span>
                      {pay > 0 && (
                        <>
                          <span className="text-text-tertiary">·</span>
                          <span className="font-mono-num font-medium text-accent-700">
                            ¥{pay.toLocaleString()}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="text-text-tertiary">›</span>
                </div>
              </Link>
              <div className="ml-3 mt-1">{renderTree(p.id, depth + 1)}</div>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <>
      <Header
        title="プロジェクト"
        right={
          <Link
            href="/projects/new"
            className="rounded-md px-2 py-1 text-[20px] font-semibold leading-none text-accent-600 hover:bg-accent-50"
            aria-label="新規"
          >
            ＋
          </Link>
        }
      />
      <div className="mx-auto max-w-[680px] space-y-3 px-3 py-3">
        {/* Filters */}
        <div className="rounded-md border border-border bg-surface p-3">
          <div className="text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
            カテゴリで絞り込み
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <button
              onClick={() => setCategoryFilter(null)}
              className={clsx(
                "rounded-pill px-2.5 py-1 text-[12px] font-medium",
                categoryFilter === null
                  ? "bg-gradient-primary text-white"
                  : "bg-bg/60 text-text-secondary hover:bg-accent-50"
              )}
            >
              すべて
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setCategoryFilter(c.id)}
                className={clsx(
                  "rounded-pill px-2.5 py-1 text-[12px] font-medium",
                  categoryFilter === c.id
                    ? "bg-gradient-primary text-white"
                    : "bg-bg/60 text-text-secondary hover:bg-accent-50"
                )}
              >
                {c.name}
              </button>
            ))}
          </div>
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-[13px] text-text-secondary">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="h-4 w-4 accent-accent-500"
            />
            アーカイブを表示
          </label>
        </div>

        {/* Tree */}
        {renderTree(null)}
      </div>
    </>
  );
}
