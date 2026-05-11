import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { trpc } from "../lib/trpc";
import { formatAmount, formatYearMonth } from "../lib/utils";
import { Button } from "../components/ui/Button";
import { format, addMonths, subMonths, addYears, subYears, parseISO } from "date-fns";

type PeriodType = "day" | "month" | "year" | "custom";
type SummaryTab = "category" | "project";

export function PaymentsPage() {
  const [periodType, setPeriodType] = useState<PeriodType>("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [summaryTab, setSummaryTab] = useState<SummaryTab>("category");
  const [selectedDetail, setSelectedDetail] = useState<{ id: string; name: string } | null>(null);

  const periodInput = {
    periodType,
    month: periodType === "month" ? format(currentDate, "yyyy-MM") : undefined,
    year: periodType === "year" ? currentDate.getFullYear() : undefined,
    date: periodType === "day" ? format(currentDate, "yyyy-MM-dd") : undefined,
  };

  const { data: categoryData } = trpc.payment.getSummaryByCategory.useQuery(periodInput, {
    enabled: summaryTab === "category",
  });
  const { data: projectData } = trpc.payment.getSummaryByProject.useQuery(periodInput, {
    enabled: summaryTab === "project",
  });
  const { data: total } = trpc.payment.totalForPeriod.useQuery(periodInput);
  const { data: detail } = trpc.payment.listByPeriod.useQuery(
    { ...periodInput, categoryId: selectedDetail?.id },
    { enabled: !!selectedDetail }
  );

  function navigate(delta: number) {
    if (periodType === "month") setCurrentDate(delta > 0 ? addMonths(currentDate, 1) : subMonths(currentDate, 1));
    else if (periodType === "year") setCurrentDate(delta > 0 ? addYears(currentDate, 1) : subYears(currentDate, 1));
    else setCurrentDate(delta > 0 ? new Date(currentDate.getTime() + 86400000) : new Date(currentDate.getTime() - 86400000));
  }

  function periodLabel() {
    if (periodType === "month") return formatYearMonth(currentDate.getFullYear(), currentDate.getMonth() + 1);
    if (periodType === "year") return `${currentDate.getFullYear()}年`;
    return format(currentDate, "yyyy/MM/dd");
  }

  const summaryItems = summaryTab === "category" ? categoryData ?? [] : (projectData ?? []).map((p) => ({ id: p.id, name: p.title, total: p.total, color: null }));

  return (
    <div className="min-h-full">
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3">
        <h1 className="text-lg font-semibold mb-2">支払い集計</h1>
        {/* Period type tabs */}
        <div className="flex gap-1 mb-2">
          {(["day", "month", "year"] as const).map((pt) => (
            <button
              key={pt}
              onClick={() => setPeriodType(pt)}
              className={`flex-1 py-1 text-xs rounded-full ${periodType === pt ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600"}`}
            >
              {pt === "day" ? "日" : pt === "month" ? "月" : "年"}
            </button>
          ))}
        </div>
        {/* Period navigation */}
        <div className="flex items-center justify-between">
          <button onClick={() => navigate(-1)}><ChevronLeft size={18} /></button>
          <span className="font-medium text-sm">{periodLabel()}</span>
          <button onClick={() => navigate(1)}><ChevronRight size={18} /></button>
        </div>
      </div>

      {/* Total */}
      <div className="px-4 py-3 border-b">
        <p className="text-xs text-gray-500">合計</p>
        <p className="text-2xl font-bold text-blue-700">{formatAmount(total ?? 0)}</p>
      </div>

      {/* Summary tab */}
      <div className="flex border-b">
        <button
          onClick={() => setSummaryTab("category")}
          className={`flex-1 py-2 text-sm font-medium ${summaryTab === "category" ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500"}`}
        >
          カテゴリ別
        </button>
        <button
          onClick={() => setSummaryTab("project")}
          className={`flex-1 py-2 text-sm font-medium ${summaryTab === "project" ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500"}`}
        >
          プロジェクト別
        </button>
      </div>

      {/* Summary list */}
      <div className="divide-y">
        {summaryItems.length === 0 ? (
          <p className="text-center text-gray-400 text-sm py-12">データがありません</p>
        ) : (
          summaryItems.map((item) => (
            <button
              key={item.id}
              className="w-full flex justify-between items-center px-4 py-3 hover:bg-gray-50 text-left"
              onClick={() => setSelectedDetail({ id: item.id, name: item.name })}
            >
              <span className="text-sm">{item.name}</span>
              <span className="font-medium text-sm">{formatAmount(item.total)}</span>
            </button>
          ))
        )}
      </div>

      {/* Detail sheet */}
      {selectedDetail && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-end justify-center" onClick={() => setSelectedDetail(null)}>
          <div className="bg-white w-full max-w-lg rounded-t-xl max-h-[60vh] overflow-auto p-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-semibold mb-3">{selectedDetail.name} - 支払い詳細</h3>
            <div className="divide-y">
              {(detail ?? []).map((p) => (
                <div key={p.id} className="flex justify-between py-2 text-sm">
                  <div>
                    <p className="font-medium">{p.record.title}</p>
                    {p.note && <p className="text-gray-500 text-xs">{p.note}</p>}
                  </div>
                  <span className="font-medium">{formatAmount(p.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
