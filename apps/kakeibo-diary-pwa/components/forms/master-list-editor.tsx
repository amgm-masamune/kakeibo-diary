"use client";

import { useState } from "react";
import type React from "react";

interface HasId {
  id: string;
  name: string;
  parentId: string | null;
}

interface MasterListEditorProps<T extends HasId> {
  title: string;
  items: T[];
  makeNew: (name: string, parentId: string | null) => T;
  onSave: (item: T) => Promise<void>;
  onDelete: (item: T) => Promise<void>;
  extraFieldsForRow?: (item: T, onChange: (partial: Partial<T>) => void) => React.ReactNode;
}

/**
 * マスタデータ（ActivityType / Category / PaymentLabel）の CRUD リストエディタ。
 * 設定画面で共通利用する汎用コンポーネント。
 */
export function MasterListEditor<T extends HasId>({
  title,
  items,
  makeNew,
  onSave,
  onDelete,
  extraFieldsForRow,
}: MasterListEditorProps<T>): React.ReactElement {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<T | null>(null);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);

  function startEdit(item: T): void {
    setEditingId(item.id);
    setEditDraft({ ...item });
  }

  function cancelEdit(): void {
    setEditingId(null);
    setEditDraft(null);
  }

  async function commitEdit(): Promise<void> {
    if (!editDraft) return;
    setSaving(true);
    try {
      await onSave(editDraft);
      cancelEdit();
    } finally {
      setSaving(false);
    }
  }

  async function handleAdd(): Promise<void> {
    const name = newName.trim();
    if (!name) return;
    setSaving(true);
    try {
      await onSave(makeNew(name, null));
      setNewName("");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: T): Promise<void> {
    if (!confirm(`「${item.name}」を削除しますか？`)) return;
    await onDelete(item);
  }

  return (
    <div className="max-w-[600px] mx-auto px-4 pt-4 pb-20">
      <h1 className="text-[20px] font-bold mb-4 text-text-primary">
        {title}
      </h1>

      {/* 追加フォーム */}
      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") void handleAdd(); }}
          placeholder="名前を入力して追加"
          className="flex-1 py-2 px-3 rounded-md border border-border bg-surface text-[14px] text-text-primary outline-none"
        />
        <button
          type="button"
          onClick={() => void handleAdd()}
          disabled={saving || !newName.trim()}
          className="py-2 px-4 rounded-md bg-gradient-accent text-white border-0 font-semibold text-[14px] cursor-pointer disabled:opacity-50"
        >
          追加
        </button>
      </div>

      {/* アイテムリスト */}
      <div className="flex flex-col gap-2">
        {items.map((item) => {
          const isEditing = editingId === item.id;
          const draft = isEditing && editDraft ? editDraft : item;

          return (
            <div
              key={item.id}
              className="bg-surface border border-border rounded-md px-3.5 py-3"
            >
              {isEditing ? (
                <div className="flex flex-col gap-2.5">
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) =>
                      setEditDraft((d) => d ? { ...d, name: e.target.value } : null)
                    }
                    className="py-1.5 px-2.5 rounded-sm border border-border text-[14px] text-text-primary outline-none"
                  />
                  {extraFieldsForRow &&
                    extraFieldsForRow(draft as T, (partial) =>
                      setEditDraft((d) => d ? { ...d, ...partial } : null),
                    )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void commitEdit()}
                      disabled={saving}
                      className="py-1.5 px-3.5 rounded-sm bg-accent-500 text-white border-0 text-[13px] font-semibold cursor-pointer disabled:opacity-50"
                    >
                      保存
                    </button>
                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="py-1.5 px-3.5 rounded-sm bg-surface-sunken border border-border text-[13px] cursor-pointer"
                    >
                      キャンセル
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-medium text-text-primary">
                    {item.name}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="py-1 px-2.5 rounded-sm bg-surface-sunken border border-border text-[12px] text-text-secondary cursor-pointer"
                    >
                      編集
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item)}
                      className="py-1 px-2.5 rounded-sm bg-transparent border border-status-danger text-[12px] text-status-danger cursor-pointer"
                    >
                      削除
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {items.length === 0 && (
          <div className="text-center py-8 px-4 text-text-tertiary text-[13px]">
            まだ登録されていません。
          </div>
        )}
      </div>
    </div>
  );
}
