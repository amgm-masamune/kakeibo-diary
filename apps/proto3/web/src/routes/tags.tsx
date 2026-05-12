import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { trpc } from "../lib/trpc";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";

export const Route = createFileRoute("/tags")({
  component: TagsPage,
});

function TagsPage() {
  const utils = trpc.useUtils();
  const { data: tags = [] } = trpc.tag.list.useQuery();
  const createMut = trpc.tag.create.useMutation({
    onSuccess: () => utils.tag.list.invalidate(),
  });
  const updateMut = trpc.tag.update.useMutation({
    onSuccess: () => utils.tag.list.invalidate(),
  });
  const deleteMut = trpc.tag.delete.useMutation({
    onSuccess: () => utils.tag.list.invalidate(),
  });
  const [newName, setNewName] = React.useState("");

  return (
    <div className="space-y-3 p-3">
      <h2 className="text-lg font-semibold">タグ管理</h2>
      <ul className="space-y-1">
        {tags.map((t) => (
          <li
            key={t.id}
            className="flex items-center gap-2 rounded border border-slate-200 bg-white p-2 text-sm"
          >
            <span
              className="inline-block h-3 w-3 rounded-full"
              style={{ backgroundColor: t.color ?? "#94a3b8" }}
            />
            <Input
              value={t.name}
              onChange={(e) => {
                const value = e.target.value;
                updateMut.mutate({ id: t.id, name: value });
              }}
              className="h-8 text-xs"
            />
            <span className="text-[10px] text-slate-500">
              {t.isSystemDefined && "システム"}
            </span>
            <button
              disabled={!t.isDeletable}
              onClick={() => {
                if (!confirm(`「${t.name}」を削除しますか?`)) return;
                deleteMut.mutate({ id: t.id });
              }}
              className="text-xs text-red-600 disabled:text-slate-300"
            >
              削除
            </button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2 pt-2">
        <Input
          placeholder="新しいタグ名"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <Button
          size="sm"
          disabled={!newName.trim() || createMut.isPending}
          onClick={() => {
            createMut.mutate({ name: newName.trim() });
            setNewName("");
          }}
        >
          ＋追加
        </Button>
      </div>
    </div>
  );
}
