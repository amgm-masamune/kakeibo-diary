import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import * as React from "react";
import { trpc } from "../lib/trpc";
import { RecordForm } from "../components/records/RecordForm";

export const Route = createFileRoute("/records/new")({
  component: RecordNew,
});

function RecordNew() {
  const navigate = useNavigate();
  const utils = trpc.useUtils();
  const createMut = trpc.record.create.useMutation({
    onSuccess: (rec) => {
      utils.record.list.invalidate();
      utils.daily.getByDate.invalidate();
      navigate({ to: "/records/$id", params: { id: rec.id } });
    },
  });

  return (
    <div className="space-y-3 p-3">
      <div className="flex items-center gap-2">
        <Link to="/records" className="text-sm text-slate-500">
          ← 戻る
        </Link>
      </div>
      <h2 className="text-lg font-semibold">新規作成</h2>
      <RecordForm
        initial={{
          type: "PROJECT",
          title: "",
          body: "",
          parentId: null,
          parentTitle: null,
          tagIds: [],
          startAt: null,
          endAt: null,
          isPrimary: true,
        }}
        submitLabel="作成"
        onSubmit={async (v) => {
          await createMut.mutateAsync({
            type: v.type,
            title: v.title,
            body: v.body || null,
            parentId: v.parentId,
            tagIds: v.tagIds,
            startAt:
              v.type === "PROJECT" ? null : v.startAt ?? new Date().toISOString(),
            endAt: v.type === "PROJECT" ? null : v.endAt,
            isPrimary: v.isPrimary,
          });
        }}
      />
    </div>
  );
}
