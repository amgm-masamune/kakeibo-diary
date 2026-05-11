import { useParams, useNavigate, Link } from "@tanstack/react-router";
import { ArrowLeft, Edit, Trash2, Clock, MapPin, CreditCard, Folder } from "lucide-react";
import { trpc } from "../lib/trpc";
import { formatTime, formatDate, formatAmount } from "../lib/utils";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "../components/ui/Dialog";
import { useState } from "react";
import { toast } from "../components/ui/Toaster";

export function RecordDetailPage() {
  const { id } = useParams({ from: "/records/$id" });
  const navigate = useNavigate();
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [childrenAction, setChildrenAction] = useState<"CASCADE" | "ORPHAN">("CASCADE");

  const { data: record } = trpc.record.getById.useQuery({ id });
  const utils = trpc.useUtils();
  const deleteMutation = trpc.record.delete.useMutation({
    onSuccess: () => {
      toast("削除しました");
      utils.record.list.invalidate();
      navigate({ to: "/records" });
    },
    onError: (e) => toast(e.message, "destructive"),
  });

  if (!record) return <div className="flex items-center justify-center h-40 text-gray-400">読み込み中...</div>;

  const isSystem = ["DAILY_ACTIVITY", "MONTHLY_ACTIVITY", "YEARLY_ACTIVITY"].includes(record.type);
  const hasChildren = record.children.length > 0;

  return (
    <div className="min-h-full">
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex justify-between items-center">
        <button onClick={() => navigate({ to: "/records" })} className="p-1">
          <ArrowLeft size={20} />
        </button>
        <span className="font-semibold text-sm truncate flex-1 text-center px-2">{record.title}</span>
        {!isSystem && (
          <div className="flex gap-1">
            <Link to="/records/$id/edit" params={{ id }}>
              <button className="p-1 text-gray-600"><Edit size={18} /></button>
            </Link>
            <button className="p-1 text-red-500" onClick={() => setDeleteDialog(true)}>
              <Trash2 size={18} />
            </button>
          </div>
        )}
      </div>

      <div className="p-4 space-y-4">
        <div className="flex flex-wrap gap-1">
          <span className={`text-xs px-2 py-1 rounded-full font-medium ${
            record.type === "PROJECT" ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"
          }`}>{record.type}</span>
          {record.recordTags.map((rt) => (
            <Badge key={rt.tagId} color={rt.tag.color}>{rt.tag.name}</Badge>
          ))}
        </div>

        {record.parent && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Folder size={14} />
            <Link to="/records/$id" params={{ id: record.parent.id }} className="hover:underline text-blue-600">
              {record.parent.title}
            </Link>
          </div>
        )}

        {record.startAt && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Clock size={14} />
            <span>{formatTime(record.startAt)} 〜 {record.endAt ? formatTime(record.endAt) : "進行中"}</span>
          </div>
        )}

        {record.location && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <MapPin size={14} />
            <span>{record.location}</span>
          </div>
        )}

        {record.body && (
          <div className="text-sm whitespace-pre-wrap text-gray-700 bg-gray-50 rounded-lg p-3">
            {record.body}
          </div>
        )}

        {record.payments.length > 0 && (
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-gray-600 mb-2">
              <CreditCard size={14} />
              <span>支払い</span>
            </div>
            <div className="divide-y">
              {record.payments.map((p) => (
                <div key={p.id} className="flex justify-between py-2 text-sm">
                  <span className="text-gray-600">{p.category.name}{p.note && ` (${p.note})`}</span>
                  <span className="font-medium">{formatAmount(p.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {record.children.length > 0 && (
          <div>
            <p className="text-sm font-medium text-gray-600 mb-2">子レコード</p>
            <div className="space-y-1">
              {record.children.map((child) => (
                <Link key={child.id} to="/records/$id" params={{ id: child.id }} className="block p-2 bg-gray-50 rounded-lg hover:bg-gray-100">
                  <p className="text-sm font-medium">{child.title}</p>
                  {child.startAt && <p className="text-xs text-gray-500">{formatTime(child.startAt)}</p>}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {deleteDialog && (
        <Dialog open onOpenChange={setDeleteDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>削除の確認</DialogTitle>
              <DialogDescription>「{record.title}」を削除しますか？</DialogDescription>
            </DialogHeader>
            {hasChildren && (
              <div className="space-y-2 my-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={childrenAction === "CASCADE"} onChange={() => setChildrenAction("CASCADE")} />
                  <span className="text-sm">子レコードもすべて削除する</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={childrenAction === "ORPHAN"} onChange={() => setChildrenAction("ORPHAN")} />
                  <span className="text-sm">子レコードをルートに移動して削除する</span>
                </label>
              </div>
            )}
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">キャンセル</Button>
              </DialogClose>
              <Button
                variant="destructive"
                onClick={() => deleteMutation.mutate({ id, childrenAction })}
                disabled={deleteMutation.isPending}
              >
                削除する
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
