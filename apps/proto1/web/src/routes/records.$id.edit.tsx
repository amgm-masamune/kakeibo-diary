import { useState, useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { PAYMENT_CATEGORIES } from "@kakeibo/proto1-domain";

function toLocalDatetimeValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

interface PaymentEntry {
  category: string;
  amount: string;
  note: string;
}

function RecordEditPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const utils = trpc.useUtils();

  const { data: record, isLoading } = trpc.record.get.useQuery({ id });
  const { data: tags } = trpc.tag.list.useQuery();

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [payments, setPayments] = useState<PaymentEntry[]>([]);

  useEffect(() => {
    if (record) {
      setTitle(record.title);
      setBody(record.body ?? "");
      if (record.startAt) setStartAt(toLocalDatetimeValue(new Date(record.startAt)));
      if (record.endAt) setEndAt(toLocalDatetimeValue(new Date(record.endAt)));
      setSelectedTagIds(record.recordTags.map((rt) => rt.tag.id));
      setPayments(
        record.payments.map((p) => ({
          category: p.category,
          amount: String(p.amount),
          note: p.note ?? "",
        })),
      );
    }
  }, [record]);

  const updateMutation = trpc.record.updateActivity.useMutation({
    onSuccess: () => {
      toast({ title: "保存しました" });
      utils.record.get.invalidate({ id });
      navigate({ to: "/records/$id", params: { id } });
    },
    onError: () => {
      toast({ title: "保存に失敗しました", variant: "destructive" });
    },
  });

  function toggleTag(tagId: string) {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((tid) => tid !== tagId) : [...prev, tagId],
    );
  }

  function addPayment() {
    setPayments((prev) => [...prev, { category: "食費", amount: "", note: "" }]);
  }

  function removePayment(i: number) {
    setPayments((prev) => prev.filter((_, j) => j !== i));
  }

  function updatePayment(i: number, field: keyof PaymentEntry, val: string) {
    setPayments((prev) => prev.map((p, j) => (j === i ? { ...p, [field]: val } : p)));
  }

  function handleSave() {
    if (!title.trim()) {
      toast({ title: "タイトルを入力してください", variant: "destructive" });
      return;
    }

    const parsedPayments = payments
      .filter((p) => p.amount)
      .map((p) => ({ category: p.category, amount: parseInt(p.amount, 10), note: p.note || undefined }));

    updateMutation.mutate({
      id,
      title: title.trim(),
      body: body || undefined,
      startAt: startAt ? new Date(startAt).toISOString() : undefined,
      endAt: endAt ? new Date(endAt).toISOString() : null,
      tagIds: selectedTagIds,
      payments: parsedPayments,
    });
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        読み込み中...
      </div>
    );
  }

  if (!record) {
    return <div className="p-4 text-muted-foreground">レコードが見つかりません</div>;
  }

  return (
    <div className="flex flex-col">
      <div className="sticky top-0 bg-background border-b z-10">
        <div className="flex items-center gap-3 px-4 py-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate({ to: "/records/$id", params: { id } })}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="flex-1 text-lg font-semibold">編集</h1>
          <Button size="sm" onClick={handleSave} disabled={updateMutation.isPending}>
            保存
          </Button>
        </div>
      </div>

      <div className="p-4 space-y-4 pb-8">
        <div className="space-y-1.5">
          <Label htmlFor="title">タイトル *</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="startAt">開始</Label>
            <Input
              id="startAt"
              type="datetime-local"
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="endAt">終了</Label>
            <Input
              id="endAt"
              type="datetime-local"
              value={endAt}
              onChange={(e) => setEndAt(e.target.value)}
            />
          </div>
        </div>

        {tags && tags.length > 0 && (
          <div className="space-y-1.5">
            <Label>タグ</Label>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id)}
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                    selectedTagIds.includes(tag.id)
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-secondary text-secondary-foreground border-transparent"
                  }`}
                >
                  {tag.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="body">本文</Label>
          <Textarea
            id="body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="メモ"
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>支払い</Label>
            <Button type="button" variant="ghost" size="sm" onClick={addPayment}>
              <Plus className="h-3 w-3 mr-1" />追加
            </Button>
          </div>
          {payments.map((p, i) => (
            <div key={i} className="flex gap-2 items-end">
              <div className="flex-1">
                <Select value={p.category} onValueChange={(v) => updatePayment(i, "category", v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PAYMENT_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Input
                className="w-24 h-8 text-xs"
                type="number"
                min="0"
                placeholder="金額"
                value={p.amount}
                onChange={(e) => updatePayment(i, "amount", e.target.value)}
              />
              <Input
                className="flex-1 h-8 text-xs"
                placeholder="メモ"
                value={p.note}
                onChange={(e) => updatePayment(i, "note", e.target.value)}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0"
                onClick={() => removePayment(i)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/records/$id/edit")({
  component: RecordEditPage,
});

