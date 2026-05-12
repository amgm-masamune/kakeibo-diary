import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { trpc } from "../lib/trpc";
import { Button } from "../components/ui/Button";
import { TagBadges } from "../components/common/TagMultiSelect";
import { formatDateTime, yen } from "../lib/utils";
import { PaymentSection } from "../components/records/PaymentSection";

export const Route = createFileRoute("/records/$id")({
  component: RecordDetail,
});

function RecordDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const utils = trpc.useUtils();
  const { data: record } = trpc.record.getById.useQuery({ id });
  const deleteMut = trpc.record.delete.useMutation({
    onSuccess: () => {
      utils.record.list.invalidate();
      navigate({ to: "/records" });
    },
  });

  if (!record) return <div className="p-4 text-sm text-slate-500">読み込み中...</div>;
  const isProject = record.type === "PROJECT";

  return (
    <div className="space-y-3 p-3">
      <div className="flex items-center gap-2">
        <Link to="/records" className="text-sm text-slate-500">
          ← 一覧
        </Link>
      </div>
      <h2 className="text-lg font-semibold">{record.title}</h2>
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded border border-slate-200 bg-white p-2">
          <div className="text-[10px] text-slate-500">親</div>
          <div className="truncate">
            {record.parent ? (
              <Link
                to="/records/$id"
                params={{ id: record.parent.id }}
                className="underline"
              >
                {record.parent.title}
              </Link>
            ) : (
              "-"
            )}
          </div>
        </div>
        <div className="rounded border border-slate-200 bg-white p-2">
          <div className="text-[10px] text-slate-500">支払い合計</div>
          <div className="font-medium text-amber-700">{yen(record.totalPayment)}</div>
        </div>
      </div>
      {record.recordTags.length > 0 && (
        <div>
          <div className="text-[10px] text-slate-500">タグ</div>
          <TagBadges
            tags={record.recordTags.map((rt) => ({
              name: rt.tag.name,
              color: rt.tag.color,
            }))}
          />
        </div>
      )}
      {!isProject && (
        <div className="rounded border border-slate-200 bg-white p-2 text-sm">
          <div className="text-[10px] text-slate-500">時間</div>
          {formatDateTime(record.startAt)}{" "}
          {record.endAt ? `〜 ${formatDateTime(record.endAt)}` : "〜 進行中"}
        </div>
      )}
      {record.body && (
        <div className="rounded border border-slate-200 bg-white p-2 text-sm whitespace-pre-wrap">
          {record.body}
        </div>
      )}

      {record.children.length > 0 && (
        <div>
          <div className="mb-1 text-xs font-medium text-slate-600">子レコード</div>
          <ul className="space-y-1">
            {record.children.map((c) => (
              <li
                key={c.id}
                className="rounded border border-slate-200 bg-white p-2 text-sm"
              >
                <Link
                  to="/records/$id"
                  params={{ id: c.id }}
                  className="flex items-center justify-between"
                >
                  <span className="truncate">
                    <span className="mr-1 text-[10px] text-slate-400">
                      [{c.type === "PROJECT" ? "P" : "A"}]
                    </span>
                    {c.title}
                  </span>
                  {c.recordTags.length > 0 && (
                    <TagBadges
                      tags={c.recordTags.map((rt) => ({
                        name: rt.tag.name,
                        color: rt.tag.color,
                      }))}
                    />
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <PaymentSection recordId={record.id} payments={record.payments} />

      <div className="flex gap-2 pt-2">
        <Link to="/records/$id/edit" params={{ id: record.id }} className="flex-1">
          <Button className="w-full" variant="secondary">
            編集
          </Button>
        </Link>
        <Button
          variant="danger"
          onClick={() => {
            if (confirm(`「${record.title}」を削除しますか?`)) {
              deleteMut.mutate({ id: record.id });
            }
          }}
        >
          削除
        </Button>
      </div>
    </div>
  );
}
