import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Plus, Edit, Trash2 } from "lucide-react";
import { trpc } from "../lib/trpc";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Label } from "../components/ui/Label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "../components/ui/Dialog";
import { toast } from "../components/ui/Toaster";

export function CategorySettingsPage() {
  const navigate = useNavigate();
  const { data: categories, refetch } = trpc.paymentCategory.list.useQuery();
  const [formOpen, setFormOpen] = useState(false);
  const [editCat, setEditCat] = useState<{ id: string; name: string; color: string | null } | null>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#10b981");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const createMutation = trpc.paymentCategory.create.useMutation({
    onSuccess: () => { toast("作成しました"); refetch(); setFormOpen(false); },
    onError: (e) => toast(e.message, "destructive"),
  });
  const updateMutation = trpc.paymentCategory.update.useMutation({
    onSuccess: () => { toast("保存しました"); refetch(); setFormOpen(false); setEditCat(null); },
    onError: (e) => toast(e.message, "destructive"),
  });
  const deleteMutation = trpc.paymentCategory.delete.useMutation({
    onSuccess: () => { toast("削除しました"); refetch(); setDeleteTarget(null); },
    onError: (e) => toast(e.message, "destructive"),
  });

  function openCreate() { setEditCat(null); setName(""); setColor("#10b981"); setFormOpen(true); }
  function openEdit(cat: { id: string; name: string; color: string | null }) {
    setEditCat(cat); setName(cat.name); setColor(cat.color ?? "#10b981"); setFormOpen(true);
  }
  function handleSubmit() {
    if (!name) return;
    if (editCat) updateMutation.mutate({ id: editCat.id, name, color });
    else createMutation.mutate({ name, color });
  }

  const systemCats = (categories ?? []).filter((c) => c.isSystemDefined);
  const userCats = (categories ?? []).filter((c) => !c.isSystemDefined);

  return (
    <div className="min-h-full">
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <button onClick={() => navigate({ to: "/settings" })}><ArrowLeft size={20} /></button>
          <h1 className="font-semibold">支払いカテゴリ管理</h1>
        </div>
        <Button size="sm" onClick={openCreate}><Plus size={14} className="mr-1" />追加</Button>
      </div>

      <div className="p-4">
        <p className="text-xs font-medium text-gray-500 mb-2">システム定義カテゴリ</p>
        <div className="space-y-2 mb-6">
          {systemCats.map((cat) => (
            <div key={cat.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2">
                {cat.color && <span className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />}
                <span className="text-sm">{cat.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400">色のみ変更可</span>
                <button onClick={() => openEdit(cat)} className="p-1 text-gray-500 hover:text-blue-600"><Edit size={14} /></button>
              </div>
            </div>
          ))}
        </div>

        <p className="text-xs font-medium text-gray-500 mb-2">ユーザー定義カテゴリ</p>
        <div className="space-y-2">
          {userCats.length === 0 ? (
            <p className="text-sm text-gray-400">カテゴリがありません</p>
          ) : (
            userCats.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between p-2 bg-white border rounded-lg">
                <div className="flex items-center gap-2">
                  {cat.color && <span className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />}
                  <span className="text-sm">{cat.name}</span>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(cat)} className="p-1 text-gray-500 hover:text-blue-600"><Edit size={14} /></button>
                  {cat.isDeletable && (
                    <button onClick={() => setDeleteTarget(cat.id)} className="p-1 text-gray-500 hover:text-red-600"><Trash2 size={14} /></button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {formOpen && (
        <Dialog open onOpenChange={(o) => { if (!o) { setFormOpen(false); setEditCat(null); } }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editCat ? "カテゴリを編集" : "カテゴリを追加"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              {!editCat?.id || !systemCats.find(c => c.id === editCat?.id) ? (
                <div>
                  <Label>カテゴリ名 *</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="カテゴリ名" className="mt-1" />
                </div>
              ) : null}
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
              <Button onClick={handleSubmit} disabled={!name && !editCat}>{editCat ? "保存" : "作成"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {deleteTarget && (
        <Dialog open onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}>
          <DialogContent>
            <DialogHeader><DialogTitle>カテゴリを削除しますか？</DialogTitle></DialogHeader>
            <p className="text-sm text-gray-600">このカテゴリが設定されている支払いは「その他」カテゴリへ移動されます。</p>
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
