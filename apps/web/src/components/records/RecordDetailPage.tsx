import { useParams, useNavigate, Link } from "@tanstack/react-router";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { formatTime, formatDate, formatAmount, formatDuration } from "@/lib/utils";
import { ArrowLeft, Edit, Clock, Folder, CreditCard } from "lucide-react";

export function RecordDetailPage() {
  const { id } = useParams({ from: "/records/$id" });
  const { data: record, isLoading } = trpc.record.get.useQuery({ id });
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        読み込み中...
      </div>
    );
  }

  if (!record) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
        <p>レコードが見つかりません</p>
        <Link to="/records"><Button variant="outline" size="sm">一覧へ戻る</Button></Link>
      </div>
    );
  }

  const totalPayment = record.payments.reduce((s, p) => s + p.amount, 0);

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="sticky top-0 bg-background border-b z-10">
        <div className="flex items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate({ to: "/records" })}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="flex-1 text-lg font-semibold truncate">{record.title}</h1>
          <Link to="/records/$id/edit" params={{ id: record.id }}>
            <Button variant="ghost" size="icon"><Edit className="h-5 w-5" /></Button>
          </Link>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Type badge */}
        <div className="flex gap-2 flex-wrap">
          <Badge variant="outline">
            {record.type === "PROJECT" ? "プロジェクト" : record.type === "DAILY_ACTIVITY" ? "デイリー" : "アクティビティ"}
          </Badge>
          {record.recordTags.map((rt) => (
            <Badge key={rt.tag.id} variant="secondary">{rt.tag.name}</Badge>
          ))}
        </div>

        {/* Time */}
        {record.startAt && (
          <div className="flex items-start gap-2">
            <Clock className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
            <div>
              <p className="text-sm">{formatDate(record.startAt)}</p>
              <p className="text-sm text-muted-foreground">
                {formatTime(record.startAt)}
                {record.endAt ? ` 〜 ${formatTime(record.endAt)}` : " 〜 (未完了)"}
                {record.endAt && ` (${formatDuration(record.startAt, record.endAt)})`}
              </p>
            </div>
          </div>
        )}

        {/* Parent */}
        {record.parent && (
          <div className="flex items-center gap-2">
            <Folder className="h-4 w-4 text-muted-foreground shrink-0" />
            <Link to="/records/$id" params={{ id: record.parent.id }}>
              <span className="text-sm text-primary hover:underline">{record.parent.title}</span>
            </Link>
          </div>
        )}

        {/* Body */}
        {record.body && (
          <>
            <Separator />
            <p className="text-sm whitespace-pre-wrap">{record.body}</p>
          </>
        )}

        {/* Payments */}
        {record.payments.length > 0 && (
          <>
            <Separator />
            <div>
              <div className="flex items-center gap-2 mb-2">
                <CreditCard className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">支払い合計: {formatAmount(totalPayment)}</span>
              </div>
              <div className="space-y-1">
                {record.payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{p.category}{p.note ? ` (${p.note})` : ""}</span>
                    <span className="font-medium">{formatAmount(p.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Sub-activities */}
        {record.children.length > 0 && (
          <>
            <Separator />
            <div>
              <p className="text-sm font-medium mb-2">サブアクティビティ ({record.children.length})</p>
              <div className="space-y-2">
                {record.children.map((child) => (
                  <Link key={child.id} to="/records/$id" params={{ id: child.id }}>
                    <div className="flex items-center gap-2 p-2 rounded-md hover:bg-muted/50">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{child.title}</p>
                        {child.startAt && (
                          <p className="text-xs text-muted-foreground">
                            {formatTime(child.startAt)}{child.endAt ? ` 〜 ${formatTime(child.endAt)}` : ""}
                          </p>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
