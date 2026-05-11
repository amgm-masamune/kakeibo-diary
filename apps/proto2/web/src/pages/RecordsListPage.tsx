import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, Filter, ChevronRight } from "lucide-react";
import { trpc } from "../lib/trpc";
import { formatTime, formatAmount } from "../lib/utils";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";

export function RecordsListPage() {
  const [excludeSystem, setExcludeSystem] = useState(true);

  const { data: allTags } = trpc.tag.list.useQuery();
  const sleepTag = allTags?.find((t) => t.name === "睡眠");

  const { data } = trpc.record.list.useQuery({
    excludeTypes: excludeSystem ? ["DAILY_ACTIVITY", "MONTHLY_ACTIVITY", "YEARLY_ACTIVITY"] : [],
    excludeTagIds: excludeSystem && sleepTag ? [sleepTag.id] : [],
    limit: 100,
  });

  const records = data?.records ?? [];

  return (
    <div className="min-h-full">
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex justify-between items-center">
        <h1 className="text-lg font-semibold">レコード</h1>
        <div className="flex gap-2">
          <Button
            variant={excludeSystem ? "secondary" : "outline"}
            size="sm"
            onClick={() => setExcludeSystem((v) => !v)}
          >
            <Filter size={14} className="mr-1" />
            フィルタ
          </Button>
          <Link to="/records/new">
            <Button size="sm">
              <Plus size={14} className="mr-1" /> 新規
            </Button>
          </Link>
        </div>
      </div>

      <div className="divide-y">
        {records.length === 0 ? (
          <p className="text-center text-gray-400 text-sm py-12">レコードがありません</p>
        ) : (
          records.map((record) => (
            <Link key={record.id} to="/records/$id" params={{ id: record.id }} className="block px-4 py-3 hover:bg-gray-50">
              <div className="flex justify-between items-start gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                      record.type === "PROJECT" ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"
                    }`}>
                      {record.type === "PROJECT" ? "P" : "A"}
                    </span>
                    <span className="font-medium text-sm truncate">{record.title}</span>
                  </div>
                  {record.startAt && (
                    <p className="text-xs text-gray-500">{formatTime(record.startAt)}</p>
                  )}
                  {record.recordTags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {record.recordTags.map((rt) => (
                        <Badge key={rt.tagId} color={rt.tag.color}>{rt.tag.name}</Badge>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1 text-gray-400">
                  {record.payments.length > 0 && (
                    <span className="text-xs text-gray-600">
                      {formatAmount(record.payments.reduce((s, p) => s + p.amount, 0))}
                    </span>
                  )}
                  <ChevronRight size={16} />
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
