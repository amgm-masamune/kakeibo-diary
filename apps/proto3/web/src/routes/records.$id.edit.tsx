import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import * as React from "react";
import { trpc } from "../lib/trpc";
import { RecordForm } from "../components/records/RecordForm";

export const Route = createFileRoute("/records/$id/edit")({
  component: RecordEdit,
});

function RecordEdit() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const utils = trpc.useUtils();
  const { data: record } = trpc.record.getById.useQuery({ id });
  const updateMut = trpc.record.update.useMutation({
    onSuccess: () => {
      utils.record.list.invalidate();
      utils.record.getById.invalidate({ id });
      utils.daily.getByDate.invalidate();
      navigate({ to: "/records/$id", params: { id } });
    },
  });

  if (!record) return <div className="p-4 text-sm text-slate-500">読み込み中...</div>;

  return (
    <div className="space-y-3 p-3">
      <div className="flex items-center gap-2">
        <Link to="/records/$id" params={{ id }} className="text-sm text-slate-500">
          ← 戻る
        </Link>
      </div>
      <h2 className="text-lg font-semibold">編集</h2>
      <RecordForm
        initial={{
          type: record.type,
          title: record.title,
          body: record.body ?? "",
          parentId: record.parent?.id ?? null,
          parentTitle: record.parent?.title ?? null,
          tagIds: record.recordTags.map((rt) => rt.tag.id),
          startAt: record.startAt ? record.startAt.toISOString() : null,
          endAt: record.endAt ? record.endAt.toISOString() : null,
          isPrimary: record.isPrimary,
        }}
        submitLabel="保存"
        onSubmit={async (v) => {
          await updateMut.mutateAsync({
            id,
            title: v.title,
            body: v.body || null,
            parentId: v.parentId,
            tagIds: v.tagIds,
            startAt: v.type === "PROJECT" ? null : v.startAt,
            endAt: v.type === "PROJECT" ? null : v.endAt,
            isPrimary: v.isPrimary,
          });
        }}
        lockType
      />
    </div>
  );
}
