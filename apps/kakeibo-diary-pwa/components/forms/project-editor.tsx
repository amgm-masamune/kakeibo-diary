"use client";

import { useEffect, useState } from "react";
import type React from "react";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { clsx } from "clsx";
import { db } from "@/lib/db";
import { saveProject } from "@/lib/db/masters";
import { newProjectId } from "@/lib/domain/ids";
import type { Project, ProjectCategoryId, ProjectId } from "@/lib/domain/types";

interface ProjectEditorProps {
  existing?: Project;
}

const DEFAULT_COLORS = [
  "#6BAF92", "#2E8FCB", "#A67B5B", "#3D4A8C",
  "#A285D8", "#E07AA8", "#D67B49", "#4FA974",
];

/** フォームフィールドのラベル。 */
function FormLabel({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <label className="block text-[11px] font-semibold tracking-[.1em] text-text-tertiary mb-1.5 uppercase">
      {children}
    </label>
  );
}

/**
 * プロジェクトの新規作成・編集フォーム。
 * `/projects/new` および `/projects/[id]/edit` から使用する。
 */
export function ProjectEditor({ existing }: ProjectEditorProps): React.ReactElement {
  const router = useRouter();
  const categories = useLiveQuery(() => db().projectCategories.toArray(), []) ?? [];

  const [title, setTitle] = useState(existing?.title ?? "");
  const [body, setBody] = useState(existing?.body ?? "");
  const [color, setColor] = useState(existing?.color ?? DEFAULT_COLORS[0]);
  const [categoryId, setCategoryId] = useState<string>(existing?.categoryId ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existing) {
      setTitle(existing.title);
      setBody(existing.body ?? "");
      setColor(existing.color);
      setCategoryId(existing.categoryId ?? "");
    }
  }, [existing?.id]);

  async function handleSave(): Promise<void> {
    const t = title.trim();
    if (!t) return;
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const project: Project = {
        id: (existing?.id ?? newProjectId()) as ProjectId,
        title: t,
        body: body.trim() || null,
        parentId: existing?.parentId ?? null,
        categoryId: (categoryId || null) as ProjectCategoryId | null,
        color,
        icon: existing?.icon ?? null,
        isArchived: existing?.isArchived ?? false,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      await saveProject(project);
      router.back();
    } finally {
      setSaving(false);
    }
  }

  const isSaveDisabled = saving || !title.trim();

  return (
    <div className="max-w-[560px] mx-auto">
      <header className="glass-header sticky top-0 z-30 flex items-center px-4 py-3 gap-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="text-[14px] text-accent-600 bg-transparent border-0 cursor-pointer"
        >
          戻る
        </button>
        <span className="flex-1 text-[16px] font-semibold text-text-primary">
          {existing ? "プロジェクトを編集" : "プロジェクトを追加"}
        </span>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={isSaveDisabled}
          className={clsx(
            "py-1.5 px-4 rounded-pill text-white border-0 font-semibold text-[14px]",
            isSaveDisabled
              ? "bg-border cursor-not-allowed"
              : "bg-accent-500 cursor-pointer",
          )}
        >
          保存
        </button>
      </header>

      <div className="px-4 pt-4 pb-20 flex flex-col gap-4">
        {/* タイトル */}
        <div>
          <FormLabel>タイトル</FormLabel>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="プロジェクト名"
            className="w-full py-2.5 px-3 rounded-md border border-border bg-surface text-[16px] font-semibold text-text-primary outline-none"
          />
        </div>

        {/* カラー */}
        <div>
          <FormLabel>カラー</FormLabel>
          <div className="flex gap-2 flex-wrap">
            {DEFAULT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={clsx(
                  "w-8 h-8 rounded-full cursor-pointer",
                  color === c ? "border-[3px] outline outline-2 outline-offset-[-3px]" : "border-2 border-transparent",
                )}
                style={{
                  background: c,
                  outlineColor: color === c ? "var(--surface)" : undefined,
                  borderColor: color === c ? "var(--text-primary)" : "transparent",
                }}
              />
            ))}
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              title="カスタムカラー"
              className="w-8 h-8 rounded-full border border-border p-0.5 cursor-pointer bg-surface"
            />
          </div>
        </div>

        {/* カテゴリ */}
        {categories.length > 0 && (
          <div>
            <FormLabel>カテゴリ</FormLabel>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full py-[9px] px-3 rounded-md border border-border bg-surface text-[14px] text-text-primary outline-none"
            >
              <option value="">カテゴリなし</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* メモ */}
        <div>
          <FormLabel>メモ</FormLabel>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            placeholder="プロジェクトの説明（任意）"
            className="w-full py-2.5 px-3 rounded-md border border-border bg-surface text-[14px] leading-[1.6] text-text-primary resize-y outline-none"
          />
        </div>
      </div>
    </div>
  );
}
