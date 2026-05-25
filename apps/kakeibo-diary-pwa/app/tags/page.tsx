"use client";
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { saveTag } from "@/lib/db/masters";
import { newTagId } from "@/lib/domain/ids";
import type { Tag } from "@/lib/domain/types";

export default function TagsPage() {
  const tags = useLiveQuery(() => db().tags.orderBy("name").toArray(), []) ?? [];
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  async function handleAdd() {
    if (!newName.trim()) return;
    const exists = tags.some((t) => t.name === newName);
    if (exists) {
      alert("同名のタグが既に存在します");
      return;
    }
    const t: Tag = {
      id: newTagId(),
      name: newName.trim(),
      presetProjectIds: [],
      presetTypeId: null,
      presetImportance: null,
      presetTagIds: [],
      presetChildTemplates: [],
    };
    await saveTag(t);
    setNewName("");
  }

  async function handleRename(id: string) {
    if (!editName.trim()) return;
    const t = await db().tags.get(id);
    if (!t) return;
    await saveTag({ ...t, name: editName.trim() });
    setEditingId(null);
  }

  return (
    <div className="max-w-md mx-auto pb-24">
      <header className="glass-header sticky top-0 z-30 px-4 py-3">
        <h1 className="text-heading-md font-semibold">タグ</h1>
      </header>
      <div className="px-4 space-y-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="新しいタグ名"
            className="flex-1 px-3 py-2 rounded-md border border-border bg-surface"
          />
          <button type="button" onClick={handleAdd} className="px-4 rounded-md bg-gradient-primary text-white font-semibold">
            追加
          </button>
        </div>
        <ul className="space-y-1.5">
          {tags.map((t) => (
            <li key={t.id} className="rounded-md border border-border bg-surface px-3 py-2 flex items-center gap-2">
              {editingId === t.id ? (
                <>
                  <input value={editName} onChange={(e) => setEditName(e.target.value)} className="flex-1 px-2 py-1 rounded border border-border" />
                  <button onClick={() => handleRename(t.id)} className="text-accent-600">保存</button>
                  <button onClick={() => setEditingId(null)} className="text-text-tertiary">×</button>
                </>
              ) : (
                <>
                  <span className="flex-1">#{t.name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(t.id);
                      setEditName(t.name);
                    }}
                    className="text-caption text-accent-600"
                  >
                    編集
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm(`「${t.name}」を削除しますか？`)) return;
                      await db().tags.delete(t.id);
                    }}
                    className="text-caption text-danger"
                  >
                    削除
                  </button>
                </>
              )}
            </li>
          ))}
          {tags.length === 0 && <li className="text-text-tertiary text-center py-8">タグはまだありません</li>}
        </ul>
      </div>
    </div>
  );
}
