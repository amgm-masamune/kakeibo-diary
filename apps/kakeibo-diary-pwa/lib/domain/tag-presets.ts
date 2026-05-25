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

export interface PendingFieldSet {
  typeIdFromTagId?: TagId;
  importanceFromTagId?: TagId;
  projectIdsFromTagIds: Map<ProjectId, Set<TagId>>;
  tagIdsFromTagIds: Map<TagId, Set<TagId>>;
  /** Map<temporary-child-id, set of source tagIds> */
  pendingChildren: Map<string, Set<TagId>>;
}

/** In-memory editing state for an Activity, including pending values from tag presets. */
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
  payments: Payment[];
  pendingFields: PendingFieldSet;
  /** Pending child activities (tentatively generated). Keyed by temporary id. */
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

/** Apply a tag's preset to the draft (recursively, with cycle protection). */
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

  // Self tag is added to tagIds
  if (!draft.tagIds.includes(tag.id)) {
    draft.tagIds.push(tag.id);
    // If not the entry tag, it was added via preset → pending
    if (tag.id !== sourceTagId) {
      const set = draft.pendingFields.tagIdsFromTagIds.get(tag.id) ?? new Set();
      set.add(sourceTagId);
      draft.pendingFields.tagIdsFromTagIds.set(tag.id, set);
    }
  }

  // typeId — single value, only when empty
  if (tag.presetTypeId && draft.typeId === null) {
    draft.typeId = tag.presetTypeId;
    draft.pendingFields.typeIdFromTagId = sourceTagId;
  }

  // importance — single value, only when default (medium) AND not explicitly user-changed
  if (tag.presetImportance && draft.importance === "medium" && !draft.pendingFields.importanceFromTagId) {
    draft.importance = tag.presetImportance;
    draft.pendingFields.importanceFromTagId = sourceTagId;
  }

  // projectIds — additive
  for (const pid of tag.presetProjectIds) {
    if (!draft.projectIds.includes(pid)) {
      draft.projectIds.push(pid);
      const set = draft.pendingFields.projectIdsFromTagIds.get(pid) ?? new Set();
      set.add(sourceTagId);
      draft.pendingFields.projectIdsFromTagIds.set(pid, set);
    }
  }

  // ChildTemplate — generate pending children
  for (const tmpl of tag.presetChildTemplates) {
    const tempId = `pending-${Math.random().toString(36).slice(2, 10)}`;
    draft.pendingChildren[tempId] = childFromTemplate(tempId, tmpl);
    const set = draft.pendingFields.pendingChildren.get(tempId) ?? new Set();
    set.add(sourceTagId);
    draft.pendingFields.pendingChildren.set(tempId, set);
  }

  // Recurse into presetTagIds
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

/** Remove a tag's preset effects (pending values are dropped; committed values stay). */
export function removeTagPreset(
  draft: ActivityDraft,
  tag: Tag,
  _tagsById: Map<string, Tag>,
): ApplyResult {
  const next = cloneDraft(draft);

  // Remove tag itself
  next.tagIds = next.tagIds.filter((id) => id !== tag.id);

  // typeId
  if (next.pendingFields.typeIdFromTagId === tag.id) {
    next.typeId = null;
    next.pendingFields.typeIdFromTagId = undefined;
  }
  // importance
  if (next.pendingFields.importanceFromTagId === tag.id) {
    next.importance = "medium";
    next.pendingFields.importanceFromTagId = undefined;
  }
  // projectIds — drop those whose source set becomes empty
  for (const [pid, set] of next.pendingFields.projectIdsFromTagIds) {
    set.delete(tag.id);
    if (set.size === 0) {
      next.projectIds = next.projectIds.filter((p) => p !== pid);
      next.pendingFields.projectIdsFromTagIds.delete(pid);
    }
  }
  // pending tagIds (added via presetTagIds)
  for (const [tagId, set] of next.pendingFields.tagIdsFromTagIds) {
    set.delete(tag.id);
    if (set.size === 0) {
      next.tagIds = next.tagIds.filter((t) => t !== tagId);
      next.pendingFields.tagIdsFromTagIds.delete(tagId);
    }
  }
  // pendingChildren
  for (const [tempId, set] of next.pendingFields.pendingChildren) {
    set.delete(tag.id);
    if (set.size === 0) {
      delete next.pendingChildren[tempId];
      next.pendingFields.pendingChildren.delete(tempId);
    }
  }

  return { draft: next };
}

/** Commit all pending values (called on save). */
export function commitPending(draft: ActivityDraft): ActivityDraft {
  const next = cloneDraft(draft);
  next.pendingFields = makeEmptyPending();
  return next;
}

/** Mark a single field as user-edited (clears its pending mark). */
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

/** Convert an existing Activity to a draft (for editing). */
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
    payments: a.payments.map((p) => ({ ...p })),
    pendingFields: makeEmptyPending(),
    pendingChildren: {},
  };
}
