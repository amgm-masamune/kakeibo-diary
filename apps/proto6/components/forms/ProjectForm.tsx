"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Project } from "@/lib/types";
import { useAppStore, newId } from "@/lib/store";
import { Button } from "@/components/common/Button";

interface Props {
  initial?: Project;
  defaults?: Partial<Project>;
  onSaved?: (id: string) => void;
}

const PRESET_COLORS = [
  "#FF7A6B",
  "#FFA76B",
  "#F5C242",
  "#9DBF6E",
  "#6BAF92",
  "#5FC8B7",
  "#6BB6E8",
  "#7A8FE0",
  "#A285D8",
  "#C772C7",
  "#E07AA8",
  "#A67B5B",
  "#8A8E96",
];

const PRESET_ICONS = ["🏠", "⛩️", "🎓", "📘", "🪴", "💼", "🏃", "🍱", "✈️", "🎨", "📷", "🎵", "💰"];

export function ProjectForm({ initial, defaults, onSaved }: Props) {
  const router = useRouter();
  const categories = useAppStore((s) => s.categories);
  const projects = useAppStore((s) => s.projects);
  const upsertProject = useAppStore((s) => s.upsertProject);

  const base = initial ?? {
    id: newId("proj"),
    title: "",
    body: "",
    parentId: defaults?.parentId ?? null,
    categoryId: defaults?.categoryId ?? null,
    tagIds: [],
    color: defaults?.color ?? "#5FC8B7",
    icon: defaults?.icon ?? "■",
    isArchived: false,
  };

  const [title, setTitle] = useState(base.title);
  const [body, setBody] = useState(base.body ?? "");
  const [parentId, setParentId] = useState<string | null>(base.parentId ?? null);
  const [categoryId, setCategoryId] = useState<string | null>(base.categoryId ?? null);
  const [color, setColor] = useState(base.color);
  const [icon, setIcon] = useState<string>(base.icon ?? "■");
  const [isArchived, setIsArchived] = useState(base.isArchived);

  const handleSave = () => {
    const p: Project = {
      id: base.id,
      title: title.trim() || "(無題)",
      body: body.trim() || undefined,
      parentId,
      categoryId,
      tagIds: base.tagIds ?? [],
      color,
      icon,
      isArchived,
    };
    upsertProject(p);
    onSaved ? onSaved(p.id) : router.back();
  };

  return (
    <div className="pb-24">
      <div className="sticky top-14 z-10 mx-auto flex max-w-[680px] items-center justify-between border-b border-border bg-bg/90 px-3 py-2 backdrop-blur-md">
        <Button variant="ghost" onClick={() => router.back()}>
          キャンセル
        </Button>
        <Button variant="primary" onClick={handleSave}>
          保存
        </Button>
      </div>
      <div className="mx-auto max-w-[680px] space-y-3 px-3 py-3">
        <div>
          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
            タイトル
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-[18px] font-semibold focus:border-accent-500 focus:outline-none"
            placeholder="プロジェクト名"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
            色
          </label>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`h-8 w-8 rounded-md border ${
                  color === c ? "border-text-primary" : "border-border"
                }`}
                style={{ backgroundColor: c }}
                aria-label={c}
              />
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
            アイコン
          </label>
          <div className="flex flex-wrap gap-1">
            {PRESET_ICONS.map((i) => (
              <button
                key={i}
                onClick={() => setIcon(i)}
                className={`flex h-9 w-9 items-center justify-center rounded-md border text-lg ${
                  icon === i
                    ? "border-accent-500 bg-accent-50"
                    : "border-border bg-surface"
                }`}
              >
                {i}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
            カテゴリ
          </label>
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setCategoryId(null)}
              className={`rounded-pill px-2.5 py-1 text-[12px] ${
                categoryId === null
                  ? "bg-text-primary text-white"
                  : "bg-bg/60 text-text-secondary"
              }`}
            >
              なし
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setCategoryId(c.id)}
                className={`rounded-pill px-2.5 py-1 text-[12px] ${
                  categoryId === c.id
                    ? "bg-gradient-primary text-white"
                    : "bg-bg/60 text-text-secondary"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
            親プロジェクト
          </label>
          <select
            value={parentId ?? ""}
            onChange={(e) => setParentId(e.target.value || null)}
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-[14px] focus:border-accent-500 focus:outline-none"
          >
            <option value="">なし</option>
            {projects
              .filter((p) => p.id !== base.id)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
            本文
          </label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="min-h-24 w-full resize-y rounded-md border border-border bg-surface px-3 py-2 text-[14px] focus:border-accent-500 focus:outline-none"
            placeholder="プロジェクトの説明"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-[13px]">
          <input
            type="checkbox"
            checked={isArchived}
            onChange={(e) => setIsArchived(e.target.checked)}
            className="h-4 w-4 accent-accent-500"
          />
          アーカイブ
        </label>
      </div>
    </div>
  );
}
