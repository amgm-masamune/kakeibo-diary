import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { formatTime, formatDate, formatAmount } from "@/lib/utils";
import { Plus, ChevronRight, Filter } from "lucide-react";
import type { RecordListItem } from "@/lib/types";

const RECORD_TYPE_LABELS = {
  ACTIVITY: "アクティビティ",
  DAILY_ACTIVITY: "デイリー",
  PROJECT: "プロジェクト",
} as const;

function RecordCard({ record }: { record: RecordListItem }) {
  const totalPayment = record.payments.reduce((s, p) => s + p.amount, 0);

  return (
    <Link to="/records/$id" params={{ id: record.id }}>
      <div className="flex items-start gap-3 p-4 hover:bg-muted/50 transition-colors">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="text-xs shrink-0">
              {RECORD_TYPE_LABELS[record.type]}
            </Badge>
            {record.recordTags.map((rt) => (
              <Badge key={rt.tag.id} variant="secondary" className="text-xs">
                {rt.tag.name}
              </Badge>
            ))}
          </div>
          <p className="font-medium truncate">{record.title}</p>
          {record.startAt && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {record.type !== "PROJECT" && formatDate(record.startAt)}
              {record.startAt && ` ${formatTime(record.startAt)}`}
              {record.endAt && ` 〜 ${formatTime(record.endAt)}`}
            </p>
          )}
          {totalPayment > 0 && (
            <p className="text-xs font-medium text-primary mt-0.5">{formatAmount(totalPayment)}</p>
          )}
        </div>
        <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
      </div>
    </Link>
  );
}

export function RecordListPage() {
  const [excludeSystem, setExcludeSystem] = useState(true);
  const { data, isLoading } = trpc.record.list.useQuery({
    excludeTypes: excludeSystem ? ["DAILY_ACTIVITY"] : [],
    excludeTagNames: excludeSystem ? ["睡眠"] : [],
    limit: 50,
  });

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="sticky top-0 bg-background border-b z-10">
        <div className="flex items-center justify-between px-4 py-3">
          <h1 className="text-lg font-semibold">レコード一覧</h1>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExcludeSystem(!excludeSystem)}
              className={excludeSystem ? "text-muted-foreground" : "text-primary"}
            >
              <Filter className="h-4 w-4" />
            </Button>
            <Link to="/records/new">
              <Button size="sm">
                <Plus className="h-4 w-4" />
                新規
              </Button>
            </Link>
          </div>
        </div>
        {!excludeSystem && (
          <p className="text-xs text-muted-foreground px-4 pb-2">
            デイリー・睡眠アクティビティを表示中
          </p>
        )}
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground">
          読み込み中...
        </div>
      ) : !data?.records.length ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
          <p>レコードがありません</p>
          <Link to="/records/new">
            <Button variant="outline" size="sm">最初のレコードを作成</Button>
          </Link>
        </div>
      ) : (
        <div className="divide-y">
          {data.records.map((record) => (
            <RecordCard key={record.id} record={record} />
          ))}
        </div>
      )}
    </div>
  );
}
