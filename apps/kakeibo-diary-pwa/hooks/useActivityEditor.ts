import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useRouter } from "next/navigation";
import { db } from "@/lib/db";
import {
  applyTagPreset,
  commitPending,
  draftFromActivity,
  makeEmptyDraft,
  markUserEdited,
  removeTagPreset,
  type ActivityDraft,
  type PaymentDraft,
} from "@/lib/domain/tag-presets";
import { saveActivityDraft, loadAncestors, loadSiblings } from "@/lib/db/activities";
import { detectConflicts, type Conflict } from "@/lib/domain/activity-constraints";
import type {
  Activity,
  ActivityId,
  ActivityType,
  ActivityTypeId,
  Importance,
  PaymentLabel,
  Project,
  ProjectId,
  Tag,
  TagId,
} from "@/lib/domain/types";

interface UseActivityEditorProps {
  existing?: Activity;
  presetStartedAt?: string;
  presetParentId?: ActivityId | null;
}

interface UseActivityEditorResult {
  draft: ActivityDraft;
  types: ActivityType[];
  projects: Project[];
  tags: Tag[];
  labels: PaymentLabel[];
  isPaymentType: boolean | undefined;
  conflicts: Conflict[];
  update: <K extends keyof ActivityDraft>(field: K, value: ActivityDraft[K]) => void;
  toggleTag: (tagId: TagId) => void;
  toggleProject: (pid: ProjectId) => void;
  chooseType: (id: ActivityTypeId | null) => void;
  chooseImportance: (v: Importance) => void;
  addPayment: () => void;
  updatePayment: (idx: number, patch: Partial<PaymentDraft>) => void;
  removePayment: (idx: number) => void;
  save: () => Promise<void>;
}

/**
 * ActivityEditor フォームのアプリケーション層フック。
 * ドラフト状態・DBクエリ・競合検出・保存ロジックを管理する。
 */
export function useActivityEditor({
  existing,
  presetStartedAt,
  presetParentId,
}: UseActivityEditorProps): UseActivityEditorResult {
  const router = useRouter();

  const [draft, setDraft] = useState<ActivityDraft>(() => {
    if (existing) return draftFromActivity(existing);
    const d = makeEmptyDraft();
    if (presetStartedAt) d.startedAt = presetStartedAt;
    if (presetParentId !== undefined) d.parentId = presetParentId;
    return d;
  });

  const types = useLiveQuery(() => db().activityTypes.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db().projects.toArray(), []) ?? [];
  const tags = useLiveQuery(() => db().tags.toArray(), []) ?? [];
  const labels = useLiveQuery(() => db().paymentLabels.toArray(), []) ?? [];

  const tagsById = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);

  const [conflicts, setConflicts] = useState<Conflict[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const placeholder: Activity = {
        id: (draft.id ?? "tmp") as ActivityId,
        title: draft.title,
        body: draft.body,
        startedAt: draft.startedAt,
        endedAt: draft.endedAt,
        typeId: draft.typeId,
        importance: draft.importance,
        parentId: draft.parentId,
        projectIds: draft.projectIds,
        tagIds: draft.tagIds,
        payments: draft.payments.map(({ _key: _, ...p }) => p),
        orderIndex: 0,
        createdAt: "",
        updatedAt: "",
      };
      const ancestors = draft.parentId ? await loadAncestors(placeholder) : [];
      const siblings = draft.parentId ? await loadSiblings(placeholder) : [];
      const cf = detectConflicts({
        draft: placeholder,
        siblings: siblings.filter((s) => s.id !== placeholder.id),
        ancestors,
      });
      if (!cancelled) setConflicts(cf);
    })();
    return () => {
      cancelled = true;
    };
  }, [draft.startedAt, draft.endedAt, draft.parentId]);

  function update<K extends keyof ActivityDraft>(field: K, value: ActivityDraft[K]): void {
    setDraft((d) => ({ ...d, [field]: value }));
  }

  function toggleTag(tagId: TagId): void {
    const tag = tagsById.get(tagId);
    if (!tag) return;
    if (draft.tagIds.includes(tagId)) {
      setDraft(removeTagPreset(draft, tag, tagsById).draft);
    } else {
      setDraft(applyTagPreset(draft, tag, tagsById).draft);
    }
  }

  function toggleProject(pid: ProjectId): void {
    setDraft((d) => {
      const isSelected = d.projectIds.includes(pid);
      const projectIds = isSelected
        ? d.projectIds.filter((p) => p !== pid)
        : [...d.projectIds, pid];
      const projectIdsFromTagIds = new Map(
        Array.from(d.pendingFields.projectIdsFromTagIds).filter(([key]) => key !== pid),
      );
      return {
        ...d,
        projectIds,
        pendingFields: { ...d.pendingFields, projectIdsFromTagIds },
      };
    });
  }

  function chooseType(id: ActivityTypeId | null): void {
    setDraft((d) => {
      const next = markUserEdited(d, "typeId");
      return { ...next, typeId: id };
    });
  }

  function chooseImportance(v: Importance): void {
    setDraft((d) => {
      const next = markUserEdited(d, "importance");
      return { ...next, importance: v };
    });
  }

  function addPayment(): void {
    setDraft((d) => ({
      ...d,
      payments: [
        ...d.payments,
        {
          amount: 0,
          labelId: null,
          paidAt: d.startedAt.slice(0, 10),
          appliedFrom: d.startedAt.slice(0, 10),
          appliedUntil: (d.endedAt ?? d.startedAt).slice(0, 10),
          _key: crypto.randomUUID(),
        },
      ],
    }));
  }

  function updatePayment(idx: number, patch: Partial<PaymentDraft>): void {
    setDraft((d) => ({
      ...d,
      payments: d.payments.map((p, i) => (i === idx ? { ...p, ...patch } : p)),
    }));
  }

  function removePayment(idx: number): void {
    setDraft((d) => ({ ...d, payments: d.payments.filter((_, i) => i !== idx) }));
  }

  async function save(): Promise<void> {
    if (!draft.title.trim()) {
      alert("タイトルを入力してください");
      return;
    }
    try {
      const committed = commitPending(draft);
      await saveActivityDraft({ draft: committed });
      router.push("/");
    } catch (e) {
      alert((e as Error).message);
    }
  }

  const selectedType = draft.typeId ? types.find((t) => t.id === draft.typeId) : undefined;
  const isPaymentType = selectedType?.isPayment;

  return {
    draft,
    types,
    projects,
    tags,
    labels,
    isPaymentType,
    conflicts,
    update,
    toggleTag,
    toggleProject,
    chooseType,
    chooseImportance,
    addPayment,
    updatePayment,
    removePayment,
    save,
  };
}
