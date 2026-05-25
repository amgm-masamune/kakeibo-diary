"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { newProjectId } from "@/lib/domain/ids";
import { saveProject } from "@/lib/db/masters";
import type { Project, ProjectCategoryId, ProjectId } from "@/lib/domain/types";

interface Props {
  existing?: Project;
}

const COLORS = ["#7CC2EA", "#B5D6B2", "#F2C879", "#E07D5D", "#D9A1C9", "#A8C9E5", "#9FB8D9"];

export function ProjectEditor({ existing }: Props) {
  const router = useRouter();
  const cats = useLiveQuery(() => db().projectCategories.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db().projects.toArray(), []) ?? [];

  const [title, setTitle] = useState(existing?.title ?? "");
  const [body, setBody] = useState(existing?.body ?? "");
  const [color, setColor] = useState(existing?.color ?? COLORS[0]);
  const [parentId, setParentId] = useState<ProjectId | null>(existing?.parentId ?? null);
  const [categoryId, setCategoryId] = useState<ProjectCategoryId | null>(existing?.categoryId ?? null);

  async function handleSave() {
    if (!title.trim()) {
      alert("タイトルを入力してください");
      return;
    }
    const now = new Date().toISOString();
    const p: Project = {
      id: existing?.id ?? newProjectId(),
      title,
      body: body || null,
      parentId,
      categoryId,
      color,
      icon: existing?.icon ?? null,
      isArchived: existing?.isArchived ?? false,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await saveProject(p);
    router.push(`/projects/${p.id}`);
  }

  return (
    <div className="max-w-md mx-auto pb-24">
      <header className="glass-header sticky top-0 z-30 px-4 py-3 flex items-center gap-2">
        <button type="button" onClick={() => router.back()} className="text-accent-600">戻る</button>
        <h1 className="flex-1 text-heading-md font-semibold">{existing ? "プロジェクト編集" : "新規プロジェクト"}</h1>
        <button type="button" onClick={handleSave} className="px-4 py-1.5 rounded-md bg-gradient-primary text-white font-semibold">保存</button>
      </header>
      <div className="px-4 space-y-4">
        <label className="block">
          <span className="text-caption text-text-secondary">タイトル</span>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-md border border-border bg-surface" />
        </label>
        <label className="block">
          <span className="text-caption text-text-secondary">本文</span>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-md border border-border bg-surface min-h-[80px]" />
        </label>
        <label className="block">
          <span className="text-caption text-text-secondary">親プロジェクト</span>
          <select value={parentId ?? ""} onChange={(e) => setParentId((e.target.value || null) as ProjectId | null)} className="mt-1 w-full px-3 py-2 rounded-md border border-border bg-surface">
            <option value="">なし</option>
            {projects.filter((p) => p.id !== existing?.id).map((p) => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-caption text-text-secondary">カテゴリ</span>
          <select value={categoryId ?? ""} onChange={(e) => setCategoryId((e.target.value || null) as ProjectCategoryId | null)} className="mt-1 w-full px-3 py-2 rounded-md border border-border bg-surface">
            <option value="">なし</option>
            {cats.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <div>
          <span className="text-caption text-text-secondary">色</span>
          <div className="mt-1 flex gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`w-8 h-8 rounded-md border-2 ${color === c ? "border-accent-500" : "border-transparent"}`}
                style={{ background: c }}
                aria-label={c}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
