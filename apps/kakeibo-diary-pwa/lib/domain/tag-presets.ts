import type {
  Activity,
  ActivityId,
  ActivityTypeId,
  ChildTemplate,
  Importance,
  Payment,
  ProjectId,
  Tag,
  TagId,
} from "./types";

/** React レンダリング用の安定したクライアントサイドキーを持つ支払い。永続化しない。 */
export type PaymentDraft = Payment & { readonly _key: string };

export interface PendingFieldSet {
  typeIdFromTagId?: TagId;
  importanceFromTagId?: TagId;
  projectIdsFromTagIds: Map<ProjectId, Set<TagId>>;
  tagIdsFromTagIds: Map<TagId, Set<TagId>>;
  /** Map<一時子アクティビティID, ソースとなるタグIDセット> */
  pendingChildren: Map<string, Set<TagId>>;
}

/** アクティビティのメモリ内編集状態。タグプリセットによる保留値を含む。 */
export interface ActivityDraft {
  id: ActivityId | null;
  title: string;
  body: string | null;
  startedAt: string;
  endedAt: string | null;
  typeId: ActivityTypeId | null;
  importance: Importance;
  parentId: ActivityId | null;
  projectIds: ProjectId[];
  tagIds: TagId[];
  payments: PaymentDraft[];
  pendingFields: PendingFieldSet;
  /** 保留中の子アクティビティ（仮生成）。一時IDをキーとする。 */
  pendingChildren: Record<string, PendingChildDraft>;
}

export interface PendingChildDraft {
  tempId: string;
  title: string;
  typeId: ActivityTypeId | null;
  projectIds: ProjectId[];
  tagIds: TagId[];
  importance: Importance;
  offsetStartMinutes: number | null;
  durationMinutes: number | null;
}

export function makeEmptyDraft(): ActivityDraft {
  return {
    id: null,
    title: "",
    body: null,
    startedAt: new Date().toISOString(),
    endedAt: null,
    typeId: null,
    importance: "medium",
    parentId: null,
    projectIds: [],
    tagIds: [],
    payments: [],
    pendingFields: makeEmptyPending(),
    pendingChildren: {},
  };
}

export function makeEmptyPending(): PendingFieldSet {
  return {
    projectIdsFromTagIds: new Map(),
    tagIdsFromTagIds: new Map(),
    pendingChildren: new Map(),
  };
}

export interface ApplyResult {
  draft: ActivityDraft;
}

/** タグのプリセットをドラフトに適用する（再帰的・循環保護付き）。 */
export function applyTagPreset(
  draft: ActivityDraft,
  tag: Tag,
  tagsById: Map<string, Tag>,
): ApplyResult {
  const next = cloneDraft(draft);
  const visited = new Set<TagId>();
  applyRec(next, tag, tagsById, visited, tag.id);
  return { draft: next };
}

function applyRec(
  draft: ActivityDraft,
  tag: Tag,
  tagsById: Map<string, Tag>,
  visited: Set<TagId>,
  sourceTagId: TagId,
): void {
  if (visited.has(tag.id)) return;
  visited.add(tag.id);

  if (!draft.tagIds.includes(tag.id)) {
    draft.tagIds.push(tag.id);
    // 起点タグ以外はプリセット経由で追加されたため → 保留状態にする
    if (tag.id !== sourceTagId) {
      const set = draft.pendingFields.tagIdsFromTagIds.get(tag.id) ?? new Set();
      set.add(sourceTagId);
      draft.pendingFields.tagIdsFromTagIds.set(tag.id, set);
    }
  }

  if (tag.presetTypeId && draft.typeId === null) {
    draft.typeId = tag.presetTypeId;
    draft.pendingFields.typeIdFromTagId = sourceTagId;
  }

  // importance はデフォルト（medium）かつユーザー未変更の場合のみ上書きする
  if (tag.presetImportance && draft.importance === "medium" && !draft.pendingFields.importanceFromTagId) {
    draft.importance = tag.presetImportance;
    draft.pendingFields.importanceFromTagId = sourceTagId;
  }

  for (const pid of tag.presetProjectIds) {
    if (!draft.projectIds.includes(pid)) {
      draft.projectIds.push(pid);
      const set = draft.pendingFields.projectIdsFromTagIds.get(pid) ?? new Set();
      set.add(sourceTagId);
      draft.pendingFields.projectIdsFromTagIds.set(pid, set);
    }
  }

  for (const tmpl of tag.presetChildTemplates) {
    const tempId = `pending-${Math.random().toString(36).slice(2, 10)}`;
    draft.pendingChildren[tempId] = childFromTemplate(tempId, tmpl);
    const set = draft.pendingFields.pendingChildren.get(tempId) ?? new Set();
    set.add(sourceTagId);
    draft.pendingFields.pendingChildren.set(tempId, set);
  }

  for (const subId of tag.presetTagIds) {
    const sub = tagsById.get(subId);
    if (sub) applyRec(draft, sub, tagsById, visited, sourceTagId);
  }
}

function childFromTemplate(tempId: string, t: ChildTemplate): PendingChildDraft {
  return {
    tempId,
    title: t.title,
    typeId: t.typeId,
    projectIds: [...t.projectIds],
    tagIds: [...t.tagIds],
    importance: t.importance ?? "medium",
    offsetStartMinutes: t.offsetStartMinutes,
    durationMinutes: t.durationMinutes,
  };
}

/** タグのプリセット効果を取り消す（保留値は削除、コミット済み値は保持）。 */
export function removeTagPreset(
  draft: ActivityDraft,
  tag: Tag,
  _tagsById: Map<string, Tag>,
): ApplyResult {
  const next = cloneDraft(draft);

  // タグ自体を削除
  next.tagIds = next.tagIds.filter((id) => id !== tag.id);

  // typeId を削除
  if (next.pendingFields.typeIdFromTagId === tag.id) {
    next.typeId = null;
    next.pendingFields.typeIdFromTagId = undefined;
  }
  // importance を削除
  if (next.pendingFields.importanceFromTagId === tag.id) {
    next.importance = "medium";
    next.pendingFields.importanceFromTagId = undefined;
  }
  // projectIds — ソースセットが空になったものを削除
  for (const [pid, set] of next.pendingFields.projectIdsFromTagIds) {
    set.delete(tag.id);
    if (set.size === 0) {
      next.projectIds = next.projectIds.filter((p) => p !== pid);
      next.pendingFields.projectIdsFromTagIds.delete(pid);
    }
  }
  // presetTagIds 経由で追加された保留タグを削除
  for (const [tagId, set] of next.pendingFields.tagIdsFromTagIds) {
    set.delete(tag.id);
    if (set.size === 0) {
      next.tagIds = next.tagIds.filter((t) => t !== tagId);
      next.pendingFields.tagIdsFromTagIds.delete(tagId);
    }
  }
  // 保留中の子アクティビティを削除
  for (const [tempId, set] of next.pendingFields.pendingChildren) {
    set.delete(tag.id);
    if (set.size === 0) {
      delete next.pendingChildren[tempId];
      next.pendingFields.pendingChildren.delete(tempId);
    }
  }

  return { draft: next };
}

/** すべての保留値を確定する（保存時に呼び出す）。 */
export function commitPending(draft: ActivityDraft): ActivityDraft {
  const next = cloneDraft(draft);
  next.pendingFields = makeEmptyPending();
  return next;
}

/** 単一フィールドをユーザー編集済みとしてマークし、保留フラグをクリアする。 */
export function markUserEdited<K extends keyof Pick<ActivityDraft, "typeId" | "importance">>(
  draft: ActivityDraft,
  field: K,
): ActivityDraft {
  const next = cloneDraft(draft);
  if (field === "typeId") next.pendingFields.typeIdFromTagId = undefined;
  if (field === "importance") next.pendingFields.importanceFromTagId = undefined;
  return next;
}

function cloneDraft(d: ActivityDraft): ActivityDraft {
  return {
    ...d,
    projectIds: [...d.projectIds],
    tagIds: [...d.tagIds],
    payments: d.payments.map((p) => ({ ...p })),
    pendingFields: {
      typeIdFromTagId: d.pendingFields.typeIdFromTagId,
      importanceFromTagId: d.pendingFields.importanceFromTagId,
      projectIdsFromTagIds: new Map(
        Array.from(d.pendingFields.projectIdsFromTagIds, ([k, v]) => [k, new Set(v)]),
      ),
      tagIdsFromTagIds: new Map(
        Array.from(d.pendingFields.tagIdsFromTagIds, ([k, v]) => [k, new Set(v)]),
      ),
      pendingChildren: new Map(
        Array.from(d.pendingFields.pendingChildren, ([k, v]) => [k, new Set(v)]),
      ),
    },
    pendingChildren: Object.fromEntries(
      Object.entries(d.pendingChildren).map(([k, v]) => [k, { ...v, projectIds: [...v.projectIds], tagIds: [...v.tagIds] }]),
    ),
  };
}

/** 既存のアクティビティをドラフトに変換する（編集用）。 */
export function draftFromActivity(a: Activity): ActivityDraft {
  return {
    id: a.id,
    title: a.title,
    body: a.body,
    startedAt: a.startedAt,
    endedAt: a.endedAt,
    typeId: a.typeId,
    importance: a.importance,
    parentId: a.parentId,
    projectIds: [...a.projectIds],
    tagIds: [...a.tagIds],
    payments: a.payments.map((p) => ({ ...p, _key: crypto.randomUUID() })),
    pendingFields: makeEmptyPending(),
    pendingChildren: {},
  };
}
