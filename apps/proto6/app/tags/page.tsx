"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Tag, ChildTemplate, Importance } from "@/lib/types";
import { useAppStore, newId } from "@/lib/store";
import { Header } from "@/components/common/Header";
import { Button } from "@/components/common/Button";
import { TagChip } from "@/components/common/TagChip";

const TAG_COLORS = [
  "#FF7A6B",
  "#FFA76B",
  "#F5C242",
  "#9DBF6E",
  "#5FC8B7",
  "#6BB6E8",
  "#7A8FE0",
  "#A285D8",
  "#E07AA8",
  "#8A8E96",
];

export default function TagsPage() {
  const router = useRouter();
  const tags = useAppStore((s) => s.tags);
  const types = useAppStore((s) => s.activityTypes);
  const projects = useAppStore((s) => s.projects);
  const upsertTag = useAppStore((s) => s.upsertTag);
  const deleteTag = useAppStore((s) => s.deleteTag);
  const upsertActivity = useAppStore((s) => s.upsertActivity);

  const [editingId, setEditingId] = useState<string | null>(null);

  const createNew = () => {
    const t: Tag = {
      id: newId("tag"),
      name: "新規タグ",
      color: TAG_COLORS[Math.floor(Math.random() * TAG_COLORS.length)],
      presetProjectIds: [],
      presetChildTemplates: [],
    };
    upsertTag(t);
    setEditingId(t.id);
  };

  const handleCreateFromTag = (tag: Tag) => {
    const now = new Date();
    const startedAt = now.toISOString();
    const parentId = newId("act");

    const parent = {
      id: parentId,
      title: tag.name,
      startedAt,
      endedAt: null,
      typeId: tag.presetTypeId ?? null,
      importance: tag.presetImportance ?? ("Medium" as Importance),
      parentId: tag.presetParentActivityId ?? null,
      projectIds: tag.presetProjectIds,
      tagIds: [tag.id],
      payments: [],
    };
    upsertActivity(parent);

    tag.presetChildTemplates.forEach((tpl) => {
      const childStart = new Date(now);
      childStart.setMinutes(childStart.getMinutes() + (tpl.offsetStartMinutes ?? 0));
      const childEnd = new Date(childStart);
      childEnd.setMinutes(childEnd.getMinutes() + (tpl.durationMinutes ?? 30));
      upsertActivity({
        id: newId("act"),
        title: tpl.title,
        startedAt: childStart.toISOString(),
        endedAt: childEnd.toISOString(),
        typeId: tpl.typeId ?? null,
        importance: tpl.importance ?? "Medium",
        parentId,
        projectIds: tpl.projectIds,
        tagIds: tpl.tagIds,
        payments: [],
      });
    });

    router.push(`/activities/${parentId}`);
  };

  return (
    <>
      <Header
        title="タグ管理"
        right={
          <button
            onClick={createNew}
            className="rounded-md px-2 py-1 text-[20px] font-semibold leading-none text-accent-600 hover:bg-accent-50"
            aria-label="新規"
          >
            ＋
          </button>
        }
      />
      <div className="mx-auto max-w-[680px] space-y-3 px-3 py-3">
        {tags.length === 0 && (
          <p className="rounded-md border border-dashed border-border bg-bg/40 p-6 text-center text-text-secondary">
            タグはまだありません。
          </p>
        )}
        {tags.map((tag) =>
          editingId === tag.id ? (
            <TagEditor
              key={tag.id}
              tag={tag}
              types={types}
              projects={projects}
              onCancel={() => setEditingId(null)}
              onSave={(t) => {
                upsertTag(t);
                setEditingId(null);
              }}
              onDelete={() => {
                if (confirm("このタグを削除しますか？")) {
                  deleteTag(tag.id);
                  setEditingId(null);
                }
              }}
            />
          ) : (
            <article
              key={tag.id}
              className="rounded-md border border-border bg-surface p-3 shadow-sm"
            >
              <div className="flex items-start gap-2">
                <TagChip name={`#${tag.name}`} color={tag.color} size="md" />
                <div className="flex-1" />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleCreateFromTag(tag)}
                >
                  このタグから作成
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingId(tag.id)}
                >
                  編集
                </Button>
              </div>
              <div className="mt-2 grid gap-1 text-[12px] text-text-secondary">
                <PresetRow label="プロジェクト">
                  {tag.presetProjectIds.length > 0
                    ? projects
                        .filter((p) => tag.presetProjectIds.includes(p.id))
                        .map((p) => p.title)
                        .join(", ")
                    : "—"}
                </PresetRow>
                <PresetRow label="種類">
                  {tag.presetTypeId
                    ? types.find((t) => t.id === tag.presetTypeId)?.name ?? "—"
                    : "—"}
                </PresetRow>
                <PresetRow label="重要度">{tag.presetImportance ?? "—"}</PresetRow>
                <PresetRow label="子テンプレート">
                  {tag.presetChildTemplates.length > 0
                    ? `${tag.presetChildTemplates.length} 件`
                    : "—"}
                </PresetRow>
              </div>
            </article>
          )
        )}
      </div>
    </>
  );
}

function PresetRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-2">
      <span className="w-24 flex-none text-[11px] uppercase tracking-wider text-text-tertiary">
        {label}
      </span>
      <span className="flex-1 truncate">{children}</span>
    </div>
  );
}

interface EditorProps {
  tag: Tag;
  types: ReturnType<typeof useAppStore.getState>["activityTypes"];
  projects: ReturnType<typeof useAppStore.getState>["projects"];
  onCancel: () => void;
  onSave: (t: Tag) => void;
  onDelete: () => void;
}

function TagEditor({ tag, types, projects, onCancel, onSave, onDelete }: EditorProps) {
  const [name, setName] = useState(tag.name);
  const [color, setColor] = useState<string>(tag.color ?? TAG_COLORS[0]);
  const [presetTypeId, setPresetTypeId] = useState<string | null>(tag.presetTypeId ?? null);
  const [presetImportance, setPresetImportance] = useState<Importance | null>(
    tag.presetImportance ?? null
  );
  const [presetProjectIds, setPresetProjectIds] = useState<string[]>(tag.presetProjectIds);
  const [templates, setTemplates] = useState<ChildTemplate[]>(tag.presetChildTemplates);

  const updateTemplate = (i: number, patch: Partial<ChildTemplate>) =>
    setTemplates((ts) =>
      ts.map((t, j) => (j === i ? { ...t, ...patch } : t))
    );

  return (
    <article className="rounded-md border border-accent-300 bg-surface p-3 shadow-md">
      <div className="grid gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-md border border-border bg-surface px-3 py-2 text-[15px] font-semibold focus:border-accent-500 focus:outline-none"
          placeholder="タグ名"
        />
        <div>
          <div className="mb-1 text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
            色
          </div>
          <div className="flex flex-wrap gap-1">
            {TAG_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`h-7 w-7 rounded-md border ${
                  color === c ? "border-text-primary" : "border-border"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
            プリセット: 種類
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setPresetTypeId(null)}
              className={`rounded-pill px-2 py-0.5 text-[12px] ${
                presetTypeId === null ? "bg-text-primary text-white" : "bg-bg/60"
              }`}
            >
              なし
            </button>
            {types.map((t) => (
              <button
                key={t.id}
                onClick={() => setPresetTypeId(t.id)}
                className={`rounded-pill px-2 py-0.5 text-[12px] ${
                  presetTypeId === t.id ? "text-white" : ""
                }`}
                style={{
                  backgroundColor: presetTypeId === t.id ? t.color : `${t.color}22`,
                  color: presetTypeId === t.id ? "#fff" : t.color,
                }}
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
            プリセット: 重要度
          </div>
          <div className="flex gap-1">
            {(["Low", "Medium", "High"] as Importance[]).map((i) => (
              <button
                key={i}
                onClick={() =>
                  setPresetImportance(presetImportance === i ? null : i)
                }
                className={`flex-1 rounded-md border px-2 py-1 text-[12px] ${
                  presetImportance === i
                    ? "border-accent-500 bg-accent-50 text-accent-700"
                    : "border-border text-text-secondary"
                }`}
              >
                {i}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
            プリセット: プロジェクト
          </div>
          <div className="flex flex-wrap gap-1.5">
            {projects.map((p) => (
              <button
                key={p.id}
                onClick={() =>
                  setPresetProjectIds((ids) =>
                    ids.includes(p.id) ? ids.filter((x) => x !== p.id) : [...ids, p.id]
                  )
                }
                className={`rounded-pill px-2 py-0.5 text-[12px] ${
                  presetProjectIds.includes(p.id) ? "text-white" : ""
                }`}
                style={{
                  backgroundColor: presetProjectIds.includes(p.id)
                    ? p.color
                    : `${p.color}22`,
                  color: presetProjectIds.includes(p.id) ? "#fff" : p.color,
                }}
              >
                {p.title}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
              子アクティビティテンプレート
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                setTemplates((ts) => [
                  ...ts,
                  {
                    title: "",
                    projectIds: [],
                    tagIds: [],
                    offsetStartMinutes: 0,
                    durationMinutes: 30,
                  },
                ])
              }
            >
              ＋ 追加
            </Button>
          </div>
          <ul className="space-y-1.5">
            {templates.map((t, i) => (
              <li
                key={i}
                className="rounded-md border border-border bg-bg/40 p-2"
              >
                <div className="flex gap-1">
                  <input
                    value={t.title}
                    onChange={(e) => updateTemplate(i, { title: e.target.value })}
                    className="flex-1 rounded border border-border bg-surface px-2 py-1 text-[13px]"
                    placeholder="タイトル"
                  />
                  <button
                    onClick={() => setTemplates((ts) => ts.filter((_, j) => j !== i))}
                    className="text-text-tertiary hover:text-[#D9534F]"
                  >
                    ×
                  </button>
                </div>
                <div className="mt-1 grid grid-cols-2 gap-1 text-[11px]">
                  <label>
                    開始オフセット(分)
                    <input
                      type="number"
                      value={t.offsetStartMinutes ?? 0}
                      onChange={(e) =>
                        updateTemplate(i, {
                          offsetStartMinutes: Number(e.target.value) || 0,
                        })
                      }
                      className="mt-0.5 w-full rounded border border-border bg-surface px-1 py-0.5"
                    />
                  </label>
                  <label>
                    期間(分)
                    <input
                      type="number"
                      value={t.durationMinutes ?? 30}
                      onChange={(e) =>
                        updateTemplate(i, {
                          durationMinutes: Number(e.target.value) || 0,
                        })
                      }
                      className="mt-0.5 w-full rounded border border-border bg-surface px-1 py-0.5"
                    />
                  </label>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <Button
          variant="primary"
          onClick={() =>
            onSave({
              ...tag,
              name: name.trim() || "(無題)",
              color,
              presetTypeId,
              presetImportance,
              presetProjectIds,
              presetChildTemplates: templates,
            })
          }
        >
          保存
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          キャンセル
        </Button>
        <div className="flex-1" />
        <Button variant="danger" onClick={onDelete}>
          削除
        </Button>
      </div>
    </article>
  );
}
