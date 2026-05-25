import { describe, it, expect } from "vitest";
import type {
  ActivityTypeId,
  ProjectId,
  Tag,
  TagId,
} from "./types";
import {
  applyTagPreset,
  removeTagPreset,
  commitPending,
  makeEmptyDraft,
  type ActivityDraft,
} from "./tag-presets";

const tid = (s: string) => s as TagId;
const pid = (s: string) => s as ProjectId;
const atid = (s: string) => s as ActivityTypeId;

type MakeTagInput = {
  id: string;
  name: string;
  presetProjectIds?: Tag["presetProjectIds"];
  presetTypeId?: Tag["presetTypeId"];
  presetImportance?: Tag["presetImportance"];
  presetTagIds?: Tag["presetTagIds"];
  presetChildTemplates?: Tag["presetChildTemplates"];
};

function makeTag(p: MakeTagInput): Tag {
  return {
    id: tid(p.id),
    name: p.name,
    presetProjectIds: p.presetProjectIds ?? [],
    presetTypeId: p.presetTypeId ?? null,
    presetImportance: p.presetImportance ?? null,
    presetTagIds: p.presetTagIds ?? [],
    presetChildTemplates: p.presetChildTemplates ?? [],
  };
}

describe("applyTagPreset (§6.2 単一値フィールド)", () => {
  it("typeId 未設定なら自動入力、設定済みならスキップ", () => {
    const tag = makeTag({ id: "t1", name: "T", presetTypeId: atid("type1") });
    const d1 = makeEmptyDraft();
    const r1 = applyTagPreset(d1, tag, new Map([[tag.id, tag]]));
    expect(r1.draft.typeId).toBe("type1");
    expect(r1.draft.pendingFields.typeIdFromTagId).toBe("t1");

    const d2 = { ...makeEmptyDraft(), typeId: atid("existing") };
    const r2 = applyTagPreset(d2, tag, new Map([[tag.id, tag]]));
    expect(r2.draft.typeId).toBe("existing");
    expect(r2.draft.pendingFields.typeIdFromTagId).toBeUndefined();
  });

  it("プロジェクトは追加（重複排除）", () => {
    const tag = makeTag({ id: "t1", name: "T", presetProjectIds: [pid("p1"), pid("p2")] });
    const d = { ...makeEmptyDraft(), projectIds: [pid("p1")] };
    const r = applyTagPreset(d, tag, new Map([[tag.id, tag]]));
    expect(r.draft.projectIds).toEqual([pid("p1"), pid("p2")]);
    // p1 は既存なので仮確定にならない
    expect(r.draft.pendingFields.projectIdsFromTagIds.get(pid("p1"))).toBeUndefined();
    expect(r.draft.pendingFields.projectIdsFromTagIds.get(pid("p2"))?.has(tid("t1"))).toBe(true);
  });
});

describe("removeTagPreset (タグを外す)", () => {
  it("仮確定値は撤去、本確定値は残る", () => {
    const tag = makeTag({
      id: "t1",
      name: "T",
      presetTypeId: atid("type1"),
      presetProjectIds: [pid("p1")],
    });
    const tags = new Map([[tag.id, tag]]);
    let draft = makeEmptyDraft();
    draft.tagIds = [tid("t1")];
    const after = applyTagPreset(draft, tag, tags);
    expect(after.draft.typeId).toBe("type1");

    const removed = removeTagPreset(after.draft, tag, tags);
    expect(removed.draft.typeId).toBeNull();
    expect(removed.draft.projectIds).not.toContain(pid("p1"));
  });

  it("本確定された値は残る (ユーザーが編集した後にタグを外しても残る)", () => {
    const tag = makeTag({ id: "t1", name: "T", presetTypeId: atid("type1") });
    const tags = new Map([[tag.id, tag]]);
    let { draft } = applyTagPreset(makeEmptyDraft(), tag, tags);
    // ユーザーが手動編集 → 本確定
    draft = { ...draft, typeId: atid("user-chosen") };
    draft.pendingFields.typeIdFromTagId = undefined;

    const removed = removeTagPreset(draft, tag, tags);
    expect(removed.draft.typeId).toBe("user-chosen");
  });
});

describe("commitPending (保存時に仮確定をクリア)", () => {
  it("仮確定はすべてクリアされ、値は残る", () => {
    const tag = makeTag({ id: "t1", name: "T", presetTypeId: atid("type1") });
    const tags = new Map([[tag.id, tag]]);
    const { draft } = applyTagPreset(makeEmptyDraft(), tag, tags);

    const committed = commitPending(draft);
    expect(committed.typeId).toBe("type1");
    expect(committed.pendingFields.typeIdFromTagId).toBeUndefined();
    expect(committed.pendingFields.projectIdsFromTagIds.size).toBe(0);
  });
});

describe("presetTagIds の再帰展開 (§6.4)", () => {
  it("循環があってもスキップする", () => {
    const a = makeTag({ id: "A", name: "A", presetTagIds: [tid("B")] });
    const b = makeTag({ id: "B", name: "B", presetTagIds: [tid("A")] });
    const tags = new Map([
      [a.id, a],
      [b.id, b],
    ]);
    const { draft } = applyTagPreset(makeEmptyDraft(), a, tags);
    expect(draft.tagIds.sort()).toEqual([tid("A"), tid("B")].sort());
  });
});

const _t: ActivityDraft = makeEmptyDraft();
void _t;
