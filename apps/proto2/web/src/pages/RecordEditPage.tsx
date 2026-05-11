import { useParams, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { trpc } from "../lib/trpc";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Textarea } from "../components/ui/Textarea";
import { Label } from "../components/ui/Label";
import { Select, SelectItem } from "../components/ui/Select";
import { toast } from "../components/ui/Toaster";
import { Plus, Trash2 } from "lucide-react";

interface Props {
  mode: "create" | "edit";
}

export function RecordEditPage({ mode }: Props) {
  const params = useParams({ strict: false });
  const id = (params as Record<string, string>).id;
  const navigate = useNavigate();

  const [type, setType] = useState<"ACTIVITY" | "PROJECT">("ACTIVITY");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [location, setLocation] = useState("");
  const [startAt, setStartAt] = useState(new Date().toISOString().slice(0, 16));
  const [endAt, setEndAt] = useState(new Date().toISOString().slice(0, 16));
  const [hasEndAt, setHasEndAt] = useState(false);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [payments, setPayments] = useState<{ categoryId: string; amount: string; note: string }[]>([]);

  const { data: record } = trpc.record.getById.useQuery({ id: id! }, { enabled: mode === "edit" && !!id });
  const { data: tags } = trpc.tag.list.useQuery();
  const { data: categories } = trpc.paymentCategory.list.useQuery();

  const utils = trpc.useUtils();
  const createActivityMutation = trpc.record.createActivity.useMutation({
    onSuccess: (r) => { toast("作成しました"); utils.record.list.invalidate(); navigate({ to: "/records/$id", params: { id: r.id } }); },
    onError: (e) => toast(e.message, "destructive"),
  });
  const createProjectMutation = trpc.record.createProject.useMutation({
    onSuccess: (r) => { toast("作成しました"); utils.record.list.invalidate(); navigate({ to: "/records/$id", params: { id: r.id } }); },
    onError: (e) => toast(e.message, "destructive"),
  });
  const updateActivityMutation = trpc.record.updateActivity.useMutation({
    onSuccess: () => { toast("保存しました"); utils.record.list.invalidate(); utils.record.getById.invalidate({ id }); navigate({ to: "/records/$id", params: { id: id! } }); },
    onError: (e) => toast(e.message, "destructive"),
  });
  const updateProjectMutation = trpc.record.updateProject.useMutation({
    onSuccess: () => { toast("保存しました"); utils.record.list.invalidate(); navigate({ to: "/records/$id", params: { id: id! } }); },
    onError: (e) => toast(e.message, "destructive"),
  });

  useEffect(() => {
    if (record && mode === "edit") {
      setType(record.type === "PROJECT" ? "PROJECT" : "ACTIVITY");
      setTitle(record.title);
      setBody(record.body ?? "");
      setLocation(record.location ?? "");
      if (record.startAt) setStartAt(new Date(record.startAt).toISOString().slice(0, 16));
      if (record.endAt) { setEndAt(new Date(record.endAt).toISOString().slice(0, 16)); setHasEndAt(true); }
      setSelectedTagIds(record.recordTags.map((rt) => rt.tagId));
      setPayments(record.payments.map((p) => ({ categoryId: p.categoryId, amount: String(p.amount), note: p.note ?? "" })));
    }
  }, [record, mode]);

  function handleSubmit() {
    if (!title) return;
    if (mode === "create") {
      if (type === "PROJECT") {
        createProjectMutation.mutate({ title, body: body || undefined });
      } else {
        // For standalone activity creation without a daily, we need to handle this case
        // Just use the latest daily or skip dailyId for now
        toast("デイリーページからアクティビティを作成してください", "destructive");
      }
      return;
    }
    if (!id) return;
    if (type === "PROJECT") {
      updateProjectMutation.mutate({ id, title, body: body || undefined });
    } else {
      updateActivityMutation.mutate({
        id,
        title,
        body: body || undefined,
        location: location || undefined,
        startAt: new Date(startAt).toISOString(),
        endAt: hasEndAt ? new Date(endAt).toISOString() : null,
        tagIds: selectedTagIds,
        payments: payments
          .filter((p) => p.categoryId && Number(p.amount) > 0)
          .map((p) => ({ categoryId: p.categoryId, amount: Number(p.amount), note: p.note || undefined })),
      });
    }
  }

  const isPending = createActivityMutation.isPending || createProjectMutation.isPending || updateActivityMutation.isPending || updateProjectMutation.isPending;
  const visibleTags = (tags ?? []).filter((t) => t.name !== "デイリー");

  return (
    <div className="min-h-full">
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex items-center gap-2">
        <button onClick={() => navigate({ to: "/records" })} className="p-1"><ArrowLeft size={20} /></button>
        <h1 className="font-semibold">{mode === "create" ? "新規レコード" : "レコード編集"}</h1>
      </div>

      <div className="p-4 space-y-4 pb-8">
        {mode === "create" && (
          <div>
            <Label>種別</Label>
            <div className="flex gap-2 mt-1">
              <button
                className={`flex-1 py-2 rounded-lg border text-sm font-medium ${type === "ACTIVITY" ? "bg-blue-50 border-blue-300 text-blue-700" : "border-gray-300"}`}
                onClick={() => setType("ACTIVITY")}
              >
                アクティビティ
              </button>
              <button
                className={`flex-1 py-2 rounded-lg border text-sm font-medium ${type === "PROJECT" ? "bg-purple-50 border-purple-300 text-purple-700" : "border-gray-300"}`}
                onClick={() => setType("PROJECT")}
              >
                プロジェクト
              </button>
            </div>
          </div>
        )}

        <div>
          <Label>タイトル *</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="タイトル" className="mt-1" />
        </div>

        {type === "ACTIVITY" && (
          <>
            <div className="flex gap-2">
              <div className="flex-1">
                <Label>開始</Label>
                <Input type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} className="mt-1" />
              </div>
              <div className="flex-1">
                <Label>終了</Label>
                {hasEndAt ? (
                  <div className="flex gap-1 mt-1">
                    <Input type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} />
                    <button className="text-gray-400 text-xs px-1" onClick={() => setHasEndAt(false)}>×</button>
                  </div>
                ) : (
                  <Button variant="outline" size="sm" className="mt-1 w-full" onClick={() => setHasEndAt(true)}>+設定</Button>
                )}
              </div>
            </div>

            <div>
              <Label>場所</Label>
              <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="場所" className="mt-1" />
            </div>

            <div>
              <Label>タグ</Label>
              <div className="flex flex-wrap gap-1 mt-1">
                {visibleTags.map((tag) => (
                  <button
                    key={tag.id}
                    onClick={() => setSelectedTagIds((prev) => prev.includes(tag.id) ? prev.filter((t) => t !== tag.id) : [...prev, tag.id])}
                    className={`px-2 py-0.5 rounded-full text-xs border ${selectedTagIds.includes(tag.id) ? "bg-blue-100 border-blue-300 text-blue-700" : "border-gray-300"}`}
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center">
                <Label>支払い</Label>
                <button
                  className="text-xs text-blue-600 flex items-center gap-1"
                  onClick={() => setPayments((prev) => [...prev, { categoryId: categories?.[0]?.id ?? "", amount: "", note: "" }])}
                >
                  <Plus size={12} /> 追加
                </button>
              </div>
              {payments.map((p, i) => (
                <div key={i} className="flex gap-2 mt-1 items-center">
                  <div className="w-28">
                    <Select value={p.categoryId} onValueChange={(v) => setPayments((prev) => prev.map((x, j) => j === i ? { ...x, categoryId: v } : x))}>
                      {(categories ?? []).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </Select>
                  </div>
                  <Input type="number" placeholder="金額" value={p.amount} onChange={(e) => setPayments((prev) => prev.map((x, j) => j === i ? { ...x, amount: e.target.value } : x))} className="w-24" />
                  <Input placeholder="メモ" value={p.note} onChange={(e) => setPayments((prev) => prev.map((x, j) => j === i ? { ...x, note: e.target.value } : x))} className="flex-1" />
                  <button onClick={() => setPayments((prev) => prev.filter((_, j) => j !== i))}><Trash2 size={14} className="text-red-400" /></button>
                </div>
              ))}
            </div>
          </>
        )}

        <div>
          <Label>メモ</Label>
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="メモ（Markdown）" className="mt-1" rows={4} />
        </div>

        <Button onClick={handleSubmit} disabled={!title || isPending} className="w-full">
          {mode === "create" ? "作成" : "保存"}
        </Button>
      </div>
    </div>
  );
}
