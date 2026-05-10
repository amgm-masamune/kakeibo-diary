import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { formatTime, formatDate, formatAmount } from "@/lib/utils";
import { ExternalLink, CreditCard, Plus, Trash2, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "@/hooks/use-toast";
import { PAYMENT_CATEGORIES } from "@kakeibo/proto1-domain";

function toLocalDatetimeValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

interface DrawerState {
  open: boolean;
  mode: "view" | "edit" | "create";
  recordId?: string;
  initialDailyId?: string;
  initialParentId?: string;
  initialTagIds?: string[];
}

interface RecordDrawerProps {
  state: DrawerState;
  onClose: () => void;
  onEdit: (id: string) => void;
  onSaved: () => void;
}

// ---- View mode ----
function ViewContent({ id, onEdit }: { id: string; onEdit: () => void }) {
  const { data: record } = trpc.record.get.useQuery({ id });
  if (!record) return <div className="text-muted-foreground text-sm">読み込み中...</div>;

  const totalPayment = record.payments.reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-semibold">{record.title}</h2>
          {record.startAt && (
            <p className="text-sm text-muted-foreground">
              {formatDate(record.startAt)} {formatTime(record.startAt)}
              {record.endAt && ` 、E${formatTime(record.endAt)}`}
            </p>
          )}
        </div>
        <div className="flex gap-1">
          <Link to="/records/$id" params={{ id: record.id }}>
            <Button variant="ghost" size="icon"><ExternalLink className="h-4 w-4" /></Button>
          </Link>
        </div>
      </div>

      {record.recordTags.length > 0 && (
        <div className="flex gap-1.5 flex-wrap">
          {record.recordTags.map((rt) => (
            <Badge key={rt.tag.id} variant="secondary">{rt.tag.name}</Badge>
          ))}
        </div>
      )}

      {record.parent && (
        <p className="text-sm text-muted-foreground">親: {record.parent.title}</p>
      )}

      {record.body && (
        <p className="text-sm whitespace-pre-wrap">{record.body}</p>
      )}

      {totalPayment > 0 && (
        <div>
          <Separator className="mb-3" />
          <div className="flex items-center gap-2 mb-2">
            <CreditCard className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">支払い: {formatAmount(totalPayment)}</span>
          </div>
          {record.payments.map((p) => (
            <div key={p.id} className="flex justify-between text-sm">
              <span className="text-muted-foreground">{p.category}{p.note ? ` (${p.note})` : ""}</span>
              <span>{formatAmount(p.amount)}</span>
            </div>
          ))}
        </div>
      )}

      <Button className="w-full" onClick={onEdit}>編集</Button>
    </div>
  );
}

// ---- Create / Edit mode ----
interface PaymentEntry {
  category: string;
  amount: string;
  note: string;
}

function EditContent({
  mode,
  recordId,
  initialDailyId,
  initialParentId,
  onSaved,
}: {
  mode: "edit" | "create";
  recordId?: string;
  initialDailyId?: string;
  initialParentId?: string;
  onSaved: () => void;
}) {
  const utils = trpc.useUtils();
  const { data: existing } = trpc.record.get.useQuery(
    { id: recordId! },
    { enabled: mode === "edit" && !!recordId },
  );
  const { data: tags } = trpc.tag.list.useQuery();

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [startAt, setStartAt] = useState(() => toLocalDatetimeValue(new Date()));
  const [endAt, setEndAt] = useState(() => toLocalDatetimeValue(new Date()));
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [parentId, setParentId] = useState<string | undefined>(initialParentId);
  const [parentTitle, setParentTitle] = useState<string>("");
  const [parentSearch, setParentSearch] = useState("");

  const { data: parentResults } = trpc.record.search.useQuery(
    { query: parentSearch },
    { enabled: parentSearch.length >= 1 },
  );

  useEffect(() => {
    if (existing && mode === "edit") {
      setTitle(existing.title);
      setBody(existing.body ?? "");
      if (existing.startAt) setStartAt(toLocalDatetimeValue(new Date(existing.startAt)));
      if (existing.endAt) setEndAt(toLocalDatetimeValue(new Date(existing.endAt)));
      setSelectedTagIds(existing.recordTags.map((rt) => rt.tag.id));
      setPayments(
        existing.payments.map((p) => ({
          category: p.category,
          amount: String(p.amount),
          note: p.note ?? "",
        })),
      );
      if (existing.parent) {
        setParentId(existing.parent.id);
        setParentTitle(existing.parent.title);
      }
    }
  }, [existing, mode]);

  const dailyId = initialDailyId ?? (existing?.dailyId ?? "");

  const createMutation = trpc.record.createActivity.useMutation({
    onSuccess: () => {
      toast({ title: "アクティビティを作成しました" });
      utils.daily.getByDate.invalidate();
      onSaved();
    },
  });
  const updateMutation = trpc.record.updateActivity.useMutation({
    onSuccess: () => { toast({ title: "保存しました" }); utils.daily.getByDate.invalidate(); onSaved(); },
  });

  function toggleTag(tagId: string) {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId],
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
    if (!dailyId) {
      toast({ title: "デイリーアクティビティが未選択です", variant: "destructive" });
      return;
    }

    const parsedPayments = payments
      .filter((p) => p.amount)
      .map((p) => ({ category: p.category, amount: parseInt(p.amount, 10), note: p.note || undefined }));

    if (mode === "create") {
      createMutation.mutate({
        title: title.trim(),
        body: body || undefined,
        startAt: new Date(startAt).toISOString(),
        endAt: endAt ? new Date(endAt).toISOString() : undefined,
        dailyId,
        parentId,
        tagIds: selectedTagIds,
        payments: parsedPayments,
      });
    } else if (mode === "edit" && recordId) {
      updateMutation.mutate({
        id: recordId,
        title: title.trim(),
        body: body || undefined,
        startAt: new Date(startAt).toISOString(),
        endAt: endAt ? new Date(endAt).toISOString() : null,
        parentId: parentId ?? null,
        tagIds: selectedTagIds,
        payments: parsedPayments,
      });
    }
  }

  const isBusy = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-4 pb-8">
      <div className="space-y-1.5">
        <Label htmlFor="title">タイトル *</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="アクティビティ名"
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

      {/* Parent activity picker */}
      <div className="space-y-1.5">
        <Label>親アクティビティ</Label>
        {parentId ? (
          <div className="flex items-center gap-2 rounded-md border px-3 py-2">
            <span className="flex-1 text-sm truncate">{parentTitle}</span>
            <button
              type="button"
              onClick={() => { setParentId(undefined); setParentTitle(""); }}
              className="shrink-0 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="relative">
            <Input
              placeholder="名前で検索して選択..."
              value={parentSearch}
              onChange={(e) => setParentSearch(e.target.value)}
            />
            {parentResults && parentResults.length > 0 && parentSearch && (
              <div className="absolute top-full left-0 right-0 z-50 mt-1 max-h-40 overflow-y-auto rounded-md border bg-background shadow-md">
                {parentResults.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className="w-full px-3 py-2 text-left text-sm hover:bg-muted"
                    onClick={() => {
                      setParentId(r.id);
                      setParentTitle(r.title);
                      setParentSearch("");
                    }}
                  >
                    {r.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Payments */}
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
            <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => removePayment(i)}>
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        ))}
      </div>

      <Button className="w-full" onClick={handleSave} disabled={isBusy}>
        {mode === "create" ? "作成" : "保存"}
      </Button>
    </div>
  );
}

// ---- Main drawer ----
export function RecordDrawer({ state, onClose, onEdit, onSaved }: RecordDrawerProps) {
  const { open, mode, recordId, initialDailyId, initialParentId } = state;

  const titles = { view: "確認", edit: "編集", create: "新規作成" };

  return (
    <Sheet open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <SheetContent side="bottom" className="max-h-[85svh] overflow-y-auto rounded-t-2xl">
        <SheetHeader className="mb-4">
          <SheetTitle>{titles[mode]}</SheetTitle>
        </SheetHeader>

        {mode === "view" && recordId && (
          <ViewContent id={recordId} onEdit={() => onEdit(recordId)} />
        )}
        {(mode === "edit" || mode === "create") && (
          <EditContent
            mode={mode}
            recordId={recordId}
            initialDailyId={initialDailyId}
            initialParentId={initialParentId}
            onSaved={onSaved}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

