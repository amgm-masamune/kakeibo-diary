import { useState, useEffect } from "react";
import { trpc, type RouterOutputs } from "../lib/trpc";
import { formatTime, formatAmount, toLocalDateTimeInput } from "../lib/utils";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Textarea } from "./ui/Textarea";
import { Label } from "./ui/Label";
import { Badge } from "./ui/Badge";
import { Select, SelectItem } from "./ui/Select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "./ui/Sheet";
import { toast } from "./ui/Toaster";
import { Plus, Trash2 } from "lucide-react";

type DrawerState =
  | { open: true; mode: "view" | "edit"; recordId: string; dailyId: string }
  | { open: true; mode: "create"; dailyId: string; tagId?: string; parentId?: string };

interface Props {
  state: DrawerState;
  onClose: () => void;
  onSaved: () => void;
  onOpenRecord?: (id: string) => void;
}

export function RecordDrawer({ state, onClose, onSaved, onOpenRecord }: Props) {
  const [mode, setMode] = useState<"view" | "edit" | "create">(state.mode);
  const recordId = state.mode !== "create" ? state.recordId : undefined;
  const dailyId = state.dailyId;

  const { data: record } = trpc.record.getById.useQuery(
    { id: recordId! },
    { enabled: !!recordId }
  );
  const { data: tags } = trpc.tag.list.useQuery();
  const { data: categories } = trpc.paymentCategory.list.useQuery();

  const utils = trpc.useUtils();
  const createMutation = trpc.record.createActivity.useMutation({
    onSuccess: () => { toast("作成しました"); onSaved(); utils.daily.getByDate.invalidate(); },
    onError: (e) => toast(e.message, "destructive"),
  });
  const updateMutation = trpc.record.updateActivity.useMutation({
    onSuccess: () => { toast("保存しました"); onSaved(); utils.daily.getByDate.invalidate(); },
    onError: (e) => toast(e.message, "destructive"),
  });
  const updateDailyMutation = trpc.record.updateDailyActivity.useMutation({
    onSuccess: () => { toast("保存しました"); onSaved(); utils.daily.getByDate.invalidate(); },
    onError: (e) => toast(e.message, "destructive"),
  });

  const now = toLocalDateTimeInput(new Date());
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [location, setLocation] = useState("");
  const [startAt, setStartAt] = useState(now);
  const [endAt, setEndAt] = useState(now);
  const [hasEndAt, setHasEndAt] = useState(true);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [payments, setPayments] = useState<{ categoryId: string; amount: string; note: string }[]>([]);

  const isDaily = record?.type === "DAILY_ACTIVITY";

  useEffect(() => {
    if (state.mode === "create") {
      setTitle("");
      setBody("");
      setLocation("");
      setStartAt(now);
      setEndAt(now);
      setHasEndAt(false);
      setPayments([]);
      const initTags = state.tagId ? [state.tagId] : [];
      setSelectedTagIds(initTags);
    }
  }, [state.mode, state.dailyId]);

  useEffect(() => {
    if (record && mode === "edit") {
      setTitle(record.title);
      setBody(record.body ?? "");
      setLocation(record.location ?? "");
      setStartAt(record.startAt ? toLocalDateTimeInput(new Date(record.startAt)) : now);
      setEndAt(record.endAt ? toLocalDateTimeInput(new Date(record.endAt)) : now);
      setHasEndAt(!!record.endAt);
      setSelectedTagIds(record.recordTags.map((rt) => rt.tagId));
      setPayments(
        record.payments.map((p) => ({
          categoryId: p.categoryId,
          amount: String(p.amount),
          note: p.note ?? "",
        }))
      );
    }
  }, [record, mode]);

  function toggleTag(id: string) {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  }

  function handleSave() {
    if (mode === "create") {
      createMutation.mutate({
        title,
        body: body || undefined,
        location: location || undefined,
        startAt: new Date(startAt).toISOString(),
        endAt: hasEndAt ? new Date(endAt).toISOString() : undefined,
        dailyId,
        tagIds: selectedTagIds,
        payments: payments
          .filter((p) => p.categoryId && Number(p.amount) > 0)
          .map((p) => ({ categoryId: p.categoryId, amount: Number(p.amount), note: p.note || undefined })),
      });
      return;
    }
    if (!recordId) return;
    if (isDaily) {
      updateDailyMutation.mutate({
        id: recordId,
        body: body || undefined,
        startAt: new Date(startAt).toISOString(),
        endAt: hasEndAt ? new Date(endAt).toISOString() : null,
      });
      return;
    }
    updateMutation.mutate({
      id: recordId,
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

  const visibleTags = (tags ?? []).filter((t) => t.name !== "デイリー" || isDaily);
  const isPending = createMutation.isPending || updateMutation.isPending || updateDailyMutation.isPending;

  return (
    <Sheet open onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>
            {mode === "create" ? "新規アクティビティ" : mode === "edit" ? "編集" : (record?.title ?? "読み込み中...")}
          </SheetTitle>
        </SheetHeader>

        {mode === "view" && record ? (
          <ViewContent
            record={record}
            onEdit={() => setMode("edit")}
            formatTime={formatTime}
            formatAmount={formatAmount}
          />
        ) : (
          <div className="p-4 space-y-4">
            {!isDaily && (
              <div>
                <Label>タイトル *</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="タイトル" className="mt-1" />
              </div>
            )}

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
                    <button className="text-gray-400 hover:text-gray-600 text-xs px-1" onClick={() => setHasEndAt(false)}>×</button>
                  </div>
                ) : (
                  <Button variant="outline" size="sm" className="mt-1 w-full" onClick={() => setHasEndAt(true)}>
                    + 設定
                  </Button>
                )}
              </div>
            </div>

            {!isDaily && (
              <>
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
                        onClick={() => toggleTag(tag.id)}
                        className={`px-2 py-0.5 rounded-full text-xs border transition-colors ${
                          selectedTagIds.includes(tag.id)
                            ? "bg-blue-100 border-blue-300 text-blue-700"
                            : "border-gray-300 text-gray-600"
                        }`}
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
                      className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                      onClick={() => setPayments((prev) => [...prev, { categoryId: categories?.[0]?.id ?? "", amount: "", note: "" }])}
                    >
                      <Plus size={12} /> 追加
                    </button>
                  </div>
                  <div className="space-y-2 mt-1">
                    {payments.map((p, i) => (
                      <div key={i} className="flex gap-2 items-center">
                        <div className="w-28">
                          <Select
                            value={p.categoryId}
                            onValueChange={(v) => setPayments((prev) => prev.map((x, j) => j === i ? { ...x, categoryId: v } : x))}
                          >
                            {(categories ?? []).map((c) => (
                              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                            ))}
                          </Select>
                        </div>
                        <Input
                          type="number"
                          placeholder="金額"
                          value={p.amount}
                          onChange={(e) => setPayments((prev) => prev.map((x, j) => j === i ? { ...x, amount: e.target.value } : x))}
                          className="w-24"
                        />
                        <Input
                          placeholder="メモ"
                          value={p.note}
                          onChange={(e) => setPayments((prev) => prev.map((x, j) => j === i ? { ...x, note: e.target.value } : x))}
                          className="flex-1"
                        />
                        <button onClick={() => setPayments((prev) => prev.filter((_, j) => j !== i))}>
                          <Trash2 size={14} className="text-red-400" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div>
              <Label>メモ</Label>
              <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="メモ（Markdown）" className="mt-1" />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                onClick={handleSave}
                disabled={(!isDaily && !title) || isPending}
                className="flex-1"
              >
                {mode === "create" ? "作成" : "保存"}
              </Button>
              <Button variant="outline" onClick={onClose}>キャンセル</Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function ViewContent({
  record,
  onEdit,
  formatTime,
  formatAmount,
}: {
  record: NonNullable<RouterOutputs["record"]["getById"]>;
  onEdit: () => void;
  formatTime: (d: Date | string) => string;
  formatAmount: (n: number) => string;
}) {
  return (
    <div className="p-4 space-y-4">
      {record.recordTags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {record.recordTags.map((rt) => (
            <Badge key={rt.tagId} color={rt.tag.color}>{rt.tag.name}</Badge>
          ))}
        </div>
      )}
      {record.startAt && (
        <p className="text-sm text-gray-600">
          {formatTime(record.startAt)} 〜 {record.endAt ? formatTime(record.endAt) : "進行中"}
        </p>
      )}
      {record.location && (
        <p className="text-sm text-gray-600">📍 {record.location}</p>
      )}
      {record.body && (
        <p className="text-sm whitespace-pre-wrap">{record.body}</p>
      )}
      {record.payments.length > 0 && (
        <div>
          <p className="text-xs font-medium text-gray-500 mb-1">支払い</p>
          {record.payments.map((p) => (
            <div key={p.id} className="flex justify-between text-sm py-1 border-b border-gray-100">
              <span>{p.category.name}{p.note && ` (${p.note})`}</span>
              <span className="font-medium">{formatAmount(p.amount)}</span>
            </div>
          ))}
        </div>
      )}
      {record.type !== "DAILY_ACTIVITY" && record.type !== "MONTHLY_ACTIVITY" && record.type !== "YEARLY_ACTIVITY" && (
        <Button onClick={onEdit} variant="outline" className="w-full">編集</Button>
      )}
    </div>
  );
}
