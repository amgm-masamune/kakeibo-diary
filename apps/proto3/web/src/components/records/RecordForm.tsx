import * as React from "react";
import type { RecordType } from "@kakeibo/proto3-domain";
import { SYSTEM_TAG_NAMES } from "@kakeibo/proto3-domain";
import { Button } from "../ui/Button";
import { Input, Label, Textarea } from "../ui/Input";
import { RecordPicker } from "../common/RecordPicker";
import { TagMultiSelect } from "../common/TagMultiSelect";

export interface RecordFormValues {
  type: RecordType;
  title: string;
  body: string;
  parentId: string | null;
  parentTitle: string | null;
  tagIds: string[];
  startAt: string | null;
  endAt: string | null;
  isPrimary: boolean;
}

interface Props {
  initial: RecordFormValues;
  submitLabel: string;
  onSubmit: (v: RecordFormValues) => Promise<void> | void;
  lockType?: boolean;
}

const toLocal = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
const fromLocal = (v: string): string | null => (v ? new Date(v).toISOString() : null);

export const RecordForm: React.FC<Props> = ({
  initial,
  submitLabel,
  onSubmit,
  lockType,
}) => {
  const [v, setV] = React.useState(initial);
  const [submitting, setSubmitting] = React.useState(false);
  const isProject = v.type === "PROJECT";

  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!v.title.trim() || submitting) return;
        setSubmitting(true);
        try {
          await onSubmit({ ...v, title: v.title.trim() });
        } finally {
          setSubmitting(false);
        }
      }}
    >
      <div>
        <Label>種別</Label>
        <div className="flex gap-2 text-xs">
          {(["ACTIVITY", "PROJECT"] as const).map((t) => (
            <button
              key={t}
              type="button"
              disabled={lockType && v.type !== t}
              onClick={() => setV({ ...v, type: t })}
              className={`rounded-full border px-3 py-1 ${
                v.type === t
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-white text-slate-700"
              } disabled:opacity-40`}
            >
              {t === "ACTIVITY" ? "アクティビティ" : "プロジェクト"}
            </button>
          ))}
        </div>
      </div>
      <div>
        <Label>タイトル</Label>
        <Input
          value={v.title}
          onChange={(e) => setV({ ...v, title: e.target.value })}
        />
      </div>
      <div>
        <Label>親レコード</Label>
        <RecordPicker
          value={v.parentId ? { id: v.parentId, title: v.parentTitle ?? "" } : null}
          onChange={(next) =>
            setV({
              ...v,
              parentId: next?.id ?? null,
              parentTitle: next?.title ?? null,
            })
          }
        />
      </div>
      <div>
        <Label>タグ</Label>
        <TagMultiSelect
          value={v.tagIds}
          onChange={(ids) => setV({ ...v, tagIds: ids })}
          excludeNames={[
            SYSTEM_TAG_NAMES.DAILY,
            SYSTEM_TAG_NAMES.MONTHLY,
            SYSTEM_TAG_NAMES.YEARLY,
          ]}
        />
      </div>
      {!isProject && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label>開始</Label>
            <Input
              type="datetime-local"
              value={toLocal(v.startAt)}
              onChange={(e) => setV({ ...v, startAt: fromLocal(e.target.value) })}
            />
          </div>
          <div>
            <Label>
              終了
              {v.endAt && (
                <button
                  type="button"
                  className="ml-2 text-[10px] text-slate-500 underline"
                  onClick={() => setV({ ...v, endAt: null })}
                >
                  クリア
                </button>
              )}
            </Label>
            <Input
              type="datetime-local"
              value={toLocal(v.endAt)}
              onChange={(e) => setV({ ...v, endAt: fromLocal(e.target.value) })}
            />
          </div>
        </div>
      )}
      <div>
        <Label>本文</Label>
        <Textarea
          value={v.body}
          onChange={(e) => setV({ ...v, body: e.target.value })}
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={v.isPrimary}
          onChange={(e) => setV({ ...v, isPrimary: e.target.checked })}
        />
        主要として表示する
      </label>
      <div className="pt-2">
        <Button
          type="submit"
          className="w-full"
          disabled={!v.title.trim() || submitting}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
};
