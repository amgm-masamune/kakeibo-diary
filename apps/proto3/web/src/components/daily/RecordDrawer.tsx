import * as React from "react";
import { Drawer } from "../ui/Drawer";
import { Button } from "../ui/Button";
import { Input, Label, Textarea } from "../ui/Input";
import { trpc } from "../../lib/trpc";
import { RecordPicker } from "../common/RecordPicker";
import { TagMultiSelect } from "../common/TagMultiSelect";
import { formatDateTime } from "../../lib/utils";
import {
  toDatetimeLocal,
  fromDatetimeLocal,
  type DrawerState,
  type RecordDraft,
} from "./types";
import { SYSTEM_TAG_NAMES } from "@kakeibo/proto1-domain";

interface Props {
  state: DrawerState;
  onClose: () => void;
  onSaved?: () => void;
}

const emptyDraft = (preset?: Partial<RecordDraft>): RecordDraft => ({
  type: "ACTIVITY",
  title: "",
  body: "",
  parentId: null,
  parentTitle: null,
  tagIds: [],
  startAt: new Date().toISOString(),
  endAt: null,
  isPrimary: true,
  ...preset,
});

export const RecordDrawer: React.FC<Props> = ({ state, onClose, onSaved }) => {
  const utils = trpc.useUtils();
  const invalidate = () => {
    utils.daily.getByDate.invalidate();
    utils.record.list.invalidate();
    utils.record.getById.invalidate();
    onSaved?.();
  };
  const createMut = trpc.record.create.useMutation({ onSuccess: invalidate });
  const updateMut = trpc.record.update.useMutation({ onSuccess: invalidate });
  const deleteMut = trpc.record.delete.useMutation({ onSuccess: invalidate });

  const [draft, setDraft] = React.useState<RecordDraft>(emptyDraft());

  React.useEffect(() => {
    if (state.mode === "create") {
      setDraft(emptyDraft(state.preset));
    } else if (state.mode === "edit" || state.mode === "view") {
      const t = state.target;
      setDraft({
        type: t.type,
        title: t.title,
        body: t.body ?? "",
        parentId: t.parent?.id ?? null,
        parentTitle: t.parent?.title ?? null,
        tagIds: t.recordTags.map((rt) => rt.tag.id),
        startAt: t.startAt ? t.startAt.toISOString() : null,
        endAt: t.endAt ? t.endAt.toISOString() : null,
        isPrimary: t.isPrimary,
      });
    }
  }, [state]);

  if (state.mode === "closed") return null;

  const isProject = draft.type === "PROJECT";
  const isCreate = state.mode === "create";
  const isEdit = state.mode === "edit";
  const isView = state.mode === "view";
  const isDaily =
    (state.mode !== "create" && state.target.type === "DAILY_ACTIVITY") ||
    draft.type === "DAILY_ACTIVITY";

  const handleSave = async () => {
    if (!draft.title.trim()) return;
    if (isCreate) {
      await createMut.mutateAsync({
        type: draft.type,
        title: draft.title.trim(),
        body: draft.body || null,
        parentId: draft.parentId,
        tagIds: draft.tagIds,
        startAt: isProject ? null : draft.startAt,
        endAt: isProject ? null : draft.endAt,
        isPrimary: draft.isPrimary,
      });
      onClose();
    } else if (isEdit && state.target) {
      await updateMut.mutateAsync({
        id: state.target.id,
        title: draft.title.trim(),
        body: draft.body || null,
        parentId: draft.parentId,
        tagIds: draft.tagIds,
        startAt: isProject ? null : draft.startAt,
        endAt: isProject ? null : draft.endAt,
        isPrimary: draft.isPrimary,
      });
      onClose();
    }
  };

  return (
    <Drawer open onClose={onClose}>
      <div className="space-y-3">
        <div className="flex items-center justify-between pb-1">
          <h3 className="text-sm font-medium text-slate-600">
            {isCreate ? "新規作成" : isEdit ? "編集" : "確認"}
          </h3>
          <button onClick={onClose} className="text-sm text-slate-500">
            ×
          </button>
        </div>

        {/* view mode */}
        {isView ? (
          <div className="space-y-3">
            <div className="text-lg font-semibold">{state.target.title}</div>
            {state.target.parent && (
              <div className="text-xs text-slate-500">
                親: {state.target.parent.title}
              </div>
            )}
            {state.target.recordTags.length > 0 && (
              <div className="flex gap-1 flex-wrap">
                {state.target.recordTags.map((rt) => (
                  <span
                    key={rt.tag.id}
                    className="rounded-full border border-slate-300 px-2 py-0.5 text-[10px]"
                    style={
                      rt.tag.color
                        ? { color: rt.tag.color, borderColor: rt.tag.color }
                        : undefined
                    }
                  >
                    {rt.tag.name}
                  </span>
                ))}
              </div>
            )}
            {(state.target.startAt || state.target.endAt) && (
              <div className="text-sm">
                {formatDateTime(state.target.startAt)} 〜{" "}
                {state.target.endAt
                  ? formatDateTime(state.target.endAt)
                  : "（未確定）"}
              </div>
            )}
            {state.target.body && (
              <p className="whitespace-pre-wrap text-sm text-slate-700">
                {state.target.body}
              </p>
            )}
            <div className="flex gap-2 pt-2">
              <Button onClick={() => state.goEdit?.()}>編集</Button>
              <Button
                variant="danger"
                onClick={async () => {
                  if (!confirm(`「${state.target.title}」を削除しますか?`)) return;
                  await deleteMut.mutateAsync({ id: state.target.id });
                  onClose();
                }}
              >
                削除
              </Button>
            </div>
          </div>
        ) : (
          /* create / edit mode */
          <div className="space-y-3">
            <div>
              <Label>種別</Label>
              <div className="flex gap-2 text-xs">
                {(["ACTIVITY", "PROJECT"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    disabled={isEdit}
                    onClick={() => setDraft({ ...draft, type: t })}
                    className={`rounded-full border px-3 py-1 ${
                      draft.type === t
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
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="例：鎌倉商店街観光"
              />
            </div>
            <div>
              <Label>親レコード</Label>
              <RecordPicker
                value={
                  draft.parentId
                    ? { id: draft.parentId, title: draft.parentTitle ?? "" }
                    : null
                }
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    parentId: v?.id ?? null,
                    parentTitle: v?.title ?? null,
                  })
                }
              />
            </div>
            <div>
              <Label>タグ</Label>
              <TagMultiSelect
                value={draft.tagIds}
                onChange={(ids) => setDraft({ ...draft, tagIds: ids })}
                excludeNames={
                  isDaily
                    ? []
                    : [
                        SYSTEM_TAG_NAMES.DAILY,
                        SYSTEM_TAG_NAMES.MONTHLY,
                        SYSTEM_TAG_NAMES.YEARLY,
                      ]
                }
              />
            </div>
            {!isProject && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>開始</Label>
                  <Input
                    type="datetime-local"
                    value={toDatetimeLocal(draft.startAt)}
                    onChange={(e) =>
                      setDraft({ ...draft, startAt: fromDatetimeLocal(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <Label>
                    終了
                    {draft.endAt && (
                      <button
                        type="button"
                        className="ml-2 text-[10px] text-slate-500 underline"
                        onClick={() => setDraft({ ...draft, endAt: null })}
                      >
                        クリア
                      </button>
                    )}
                  </Label>
                  <Input
                    type="datetime-local"
                    value={toDatetimeLocal(draft.endAt)}
                    onChange={(e) =>
                      setDraft({ ...draft, endAt: fromDatetimeLocal(e.target.value) })
                    }
                  />
                </div>
              </div>
            )}
            <div>
              <Label>本文</Label>
              <Textarea
                value={draft.body}
                onChange={(e) => setDraft({ ...draft, body: e.target.value })}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={draft.isPrimary}
                onChange={(e) => setDraft({ ...draft, isPrimary: e.target.checked })}
              />
              主要として表示する
            </label>
            <div className="flex gap-2 pt-2">
              <Button variant="secondary" onClick={onClose} className="flex-1">
                キャンセル
              </Button>
              <Button
                onClick={handleSave}
                className="flex-1"
                disabled={
                  !draft.title.trim() || createMut.isPending || updateMut.isPending
                }
              >
                {isCreate ? "作成" : "保存"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Drawer>
  );
};
