"use client";
import { useState } from "react";

export interface MasterItem {
  id: string;
  name: string;
  parentId: string | null;
  color?: string | null;
  isUserDefined: boolean;
}

interface Props<T extends MasterItem> {
  title: string;
  items: T[];
  makeNew: (name: string, parentId: string | null) => T;
  onSave: (item: T) => Promise<void>;
  onDelete: (item: T) => Promise<void>;
  extraFieldsForRow?: (item: T, onChange: (patch: Partial<T>) => void) => React.ReactNode;
  /** Optional extra fields for the "add new" form. */
  extraFieldsForNew?: (
    state: Record<string, unknown>,
    setState: (patch: Record<string, unknown>) => void,
  ) => React.ReactNode;
  /** Combine extra new-form state with the base call. */
  applyExtraToNew?: (item: T, extras: Record<string, unknown>) => T;
}

export function MasterListEditor<T extends MasterItem>({
  title,
  items,
  makeNew,
  onSave,
  onDelete,
  extraFieldsForRow,
  extraFieldsForNew,
  applyExtraToNew,
}: Props<T>) {
  const [newName, setNewName] = useState("");
  const [newParent, setNewParent] = useState<string>("");
  const [extras, setExtras] = useState<Record<string, unknown>>({});
  const [editingId, setEditingId] = useState<string | null>(null);

  function patchExtras(p: Record<string, unknown>) {
    setExtras((prev) => ({ ...prev, ...p }));
  }

  async function handleAdd() {
    if (!newName.trim()) return;
    let item = makeNew(newName.trim(), newParent || null);
    if (applyExtraToNew) item = applyExtraToNew(item, extras);
    await onSave(item);
    setNewName("");
    setNewParent("");
    setExtras({});
  }

  return (
    <div className="max-w-md mx-auto pb-24">
      <header className="glass-header sticky top-0 z-30 px-4 py-3">
        <h1 className="text-heading-md font-semibold">{title}</h1>
      </header>
      <div className="px-4 space-y-3">
        <div className="rounded-md border border-border bg-surface p-3 space-y-2">
          <div className="text-caption text-text-secondary">新規追加</div>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-border bg-surface"
            placeholder="名前"
          />
          <select
            value={newParent}
            onChange={(e) => setNewParent(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-border bg-surface"
          >
            <option value="">親なし</option>
            {items.map((it) => (
              <option key={it.id} value={it.id}>
                {it.name}
              </option>
            ))}
          </select>
          {extraFieldsForNew?.(extras, patchExtras)}
          <button
            type="button"
            onClick={handleAdd}
            className="w-full py-2 rounded-md bg-gradient-primary text-white font-semibold"
          >
            追加
          </button>
        </div>

        <ul className="space-y-2">
          {items.map((it) => {
            const parent = items.find((p) => p.id === it.parentId);
            return (
              <li key={it.id} className="rounded-md border border-border bg-surface p-3">
                {editingId === it.id ? (
                  <RowEditor<T>
                    item={it}
                    items={items}
                    onCancel={() => setEditingId(null)}
                    onSave={async (patch) => {
                      await onSave({ ...it, ...patch });
                      setEditingId(null);
                    }}
                    extraFields={extraFieldsForRow}
                  />
                ) : (
                  <div className="flex items-center gap-2">
                    {it.color && <span className="w-2.5 h-2.5 rounded-sm" style={{ background: it.color }} />}
                    <div className="flex-1">
                      <div className="font-semibold">{it.name}</div>
                      {parent && <div className="text-caption text-text-tertiary">↳ 親: {parent.name}</div>}
                    </div>
                    <button onClick={() => setEditingId(it.id)} className="text-caption text-accent-600">
                      編集
                    </button>
                    {it.isUserDefined && (
                      <button
                        onClick={async () => {
                          if (!confirm(`「${it.name}」を削除しますか？参照中の場合は参照が外れます。`)) return;
                          await onDelete(it);
                        }}
                        className="text-caption text-danger"
                      >
                        削除
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function RowEditor<T extends MasterItem>({
  item,
  items,
  onCancel,
  onSave,
  extraFields,
}: {
  item: T;
  items: T[];
  onCancel: () => void;
  onSave: (patch: Partial<T>) => Promise<void>;
  extraFields?: (item: T, onChange: (patch: Partial<T>) => void) => React.ReactNode;
}) {
  const [name, setName] = useState(item.name);
  const [parentId, setParentId] = useState<string>(item.parentId ?? "");
  const [patch, setPatch] = useState<Partial<T>>({});

  return (
    <div className="space-y-2">
      <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded border border-border" />
      <select value={parentId} onChange={(e) => setParentId(e.target.value)} className="w-full px-3 py-2 rounded border border-border">
        <option value="">親なし</option>
        {items
          .filter((p) => p.id !== item.id)
          .map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
      </select>
      {extraFields?.({ ...item, ...patch }, (p) => setPatch((prev) => ({ ...prev, ...p })))}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-2 rounded border border-border"
        >
          キャンセル
        </button>
        <button
          type="button"
          onClick={() => onSave({ ...(patch as Partial<T>), name, parentId: (parentId || null) as T["parentId"] })}
          className="flex-1 py-2 rounded bg-gradient-primary text-white font-semibold"
        >
          保存
        </button>
      </div>
    </div>
  );
}
