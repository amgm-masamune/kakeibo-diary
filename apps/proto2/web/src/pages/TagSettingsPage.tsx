import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Plus, Edit, Trash2 } from "lucide-react";
import { trpc } from "../lib/trpc";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Label } from "../components/ui/Label";
import { Badge } from "../components/ui/Badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "../components/ui/Dialog";
import { toast } from "../components/ui/Toaster";

export function TagSettingsPage() {
  const navigate = useNavigate();
  const { data: tags, refetch } = trpc.tag.list.useQuery();
  const [formOpen, setFormOpen] = useState(false);
  const [editTag, setEditTag] = useState<{ id: string; name: string; color: string | null } | null>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#3b82f6");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const utils = trpc.useUtils();
  const createMutation = trpc.tag.create.useMutation({
    onSuccess: () => { toast("作成しました"); refetch(); setFormOpen(false); },
    onError: (e) => toast(e.message, "destructive"),
  });
  const updateMutation = trpc.tag.update.useMutation({
    onSuccess: () => { toast("保存しました"); refetch(); setFormOpen(false); setEditTag(null); },
    onError: (e) => toast(e.message, "destructive"),
  });
  const deleteMutation = trpc.tag.delete.useMutation({
    onSuccess: () => { toast("削除しました"); refetch(); setDeleteTarget(null); },
    onError: (e) => toast(e.message, "destructive"),
  });

  function openCreate() { setEditTag(null); setName(""); setColor("#3b82f6"); setFormOpen(true); }
  function openEdit(tag: { id: string; name: string; color: string | null }) {
    setEditTag(tag); setName(tag.name); setColor(tag.color ?? "#3b82f6"); setFormOpen(true);
  }
  function handleSubmit() {
    if (!name) return;
    if (editTag) updateMutation.mutate({ id: editTag.id, name, color });
    else createMutation.mutate({ name, color });
  }

  const systemTags = (tags ?? []).filter((t) => t.isSystemDefined);
  const userTags = (tags ?? []).filter((t) => !t.isSystemDefined);

  return (
    <div className="min-h-full">
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <button onClick={() => navigate({ to: "/settings" })}><ArrowLeft size={20} /></button>
          <h1 className="font-semibold">タグ管理</h1>
        </div>
        <Button size="sm" onClick={openCreate}><Plus size={14} className="mr-1" />追加</Button>
      </div>

      <div className="p-4">
        <p className="text-xs font-medium text-gray-500 mb-2">システム定義タグ</p>
        <div className="space-y-2 mb-6">
          {systemTags.map((tag) => (
            <div key={tag.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
              <Badge color={tag.color}>{tag.name}</Badge>
              <span className="text-xs text-gray-400">編集不可</span>
            </div>
          ))}
        </div>

        <p className="text-xs font-medium text-gray-500 mb-2">ユーザー定義タグ</p>
        <div className="space-y-2">
          {userTags.length === 0 ? (
            <p className="text-sm text-gray-400">タグがありません</p>
          ) : (
            userTags.map((tag) => (
              <div key={tag.id} className="flex items-center justify-between p-2 bg-white border rounded-lg">
                <Badge color={tag.color}>{tag.name}</Badge>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(tag)} className="p-1 text-gray-500 hover:text-blue-600"><Edit size={14} /></button>
                  {tag.isDeletable && (
                    <button onClick={() => setDeleteTarget(tag.id)} className="p-1 text-gray-500 hover:text-red-600"><Trash2 size={14} /></button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {formOpen && (
        <Dialog open onOpenChange={(o) => { if (!o) { setFormOpen(false); setEditTag(null); } }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editTag ? "タグを編集" : "タグを追加"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>タグ名 *</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="タグ名" className="mt-1" />
              </div>
              <div>
                <Label>色</Label>
                <div className="flex items-center gap-2 mt-1">
                  <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-8 h-8 rounded cursor-pointer" />
                  <Input value={color} onChange={(e) => setColor(e.target.value)} className="w-28" />
                </div>
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">キャンセル</Button></DialogClose>
              <Button onClick={handleSubmit} disabled={!name}>{editTag ? "保存" : "作成"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {deleteTarget && (
        <Dialog open onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}>
          <DialogContent>
            <DialogHeader><DialogTitle>タグを削除しますか？</DialogTitle></DialogHeader>
            <p className="text-sm text-gray-600">このタグが付与されているアクティビティからタグが除去されます。</p>
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">キャンセル</Button></DialogClose>
              <Button variant="destructive" onClick={() => deleteMutation.mutate({ id: deleteTarget })} disabled={deleteMutation.isPending}>削除</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
