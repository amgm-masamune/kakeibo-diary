import { createFileRoute, Link } from "@tanstack/react-router";
import * as React from "react";
import { trpc } from "../lib/trpc";
import { Button } from "../components/ui/Button";
import { TagBadges } from "../components/common/TagMultiSelect";
import { SYSTEM_TAG_NAMES } from "@kakeibo/proto3-domain";
import type { RecordType } from "@kakeibo/proto3-domain";

export const Route = createFileRoute("/records/")({
  component: RecordsList,
});

interface Node {
  id: string;
  type: RecordType;
  title: string;
  isPrimary: boolean;
  recordTags: { tag: { id: string; name: string; color: string | null } }[];
  parentId: string | null;
  children: Node[];
}

function RecordsList() {
  const { data: tags = [] } = trpc.tag.list.useQuery();
  const defaultExcludeNames = React.useMemo(
    () => [
      SYSTEM_TAG_NAMES.DAILY,
      SYSTEM_TAG_NAMES.MONTHLY,
      SYSTEM_TAG_NAMES.YEARLY,
      SYSTEM_TAG_NAMES.SLEEP,
    ],
    [],
  );
  const [excludeTagIds, setExcludeTagIds] = React.useState<string[]>([]);
  React.useEffect(() => {
    if (tags.length === 0) return;
    setExcludeTagIds(
      tags.filter((t) => defaultExcludeNames.includes(t.name as never)).map((t) => t.id),
    );
  }, [tags, defaultExcludeNames]);

  const [search, setSearch] = React.useState("");

  const { data: records = [] } = trpc.record.list.useQuery({
    excludeTagIds,
    search: search || undefined,
  });

  // Build tree
  const tree = React.useMemo<Node[]>(() => {
    const byId = new Map<string, Node>();
    records.forEach((r) =>
      byId.set(r.id, {
        id: r.id,
        type: r.type,
        title: r.title,
        isPrimary: r.isPrimary,
        recordTags: r.recordTags,
        parentId: r.parentId,
        children: [],
      }),
    );
    const roots: Node[] = [];
    records.forEach((r) => {
      const node = byId.get(r.id)!;
      if (r.parentId && byId.has(r.parentId)) {
        byId.get(r.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    });
    return roots;
  }, [records]);

  return (
    <div className="space-y-2 p-3">
      <div className="flex items-center gap-2">
        <input
          className="h-9 flex-1 rounded-md border border-slate-300 px-3 text-sm"
          placeholder="検索"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Link to="/records/new">
          <Button size="sm">＋新規</Button>
        </Link>
      </div>
      <div className="rounded-md border border-slate-200 bg-white p-2">
        {tree.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-500">
            該当するレコードがありません。
          </div>
        ) : (
          <ul className="space-y-1">
            {tree.map((n) => (
              <TreeNode key={n.id} node={n} depth={0} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

const TreeNode: React.FC<{ node: Node; depth: number }> = ({ node, depth }) => {
  const [open, setOpen] = React.useState(depth < 1);
  const hasChildren = node.children.length > 0;
  return (
    <li>
      <div
        className="flex items-center gap-1 rounded px-1 py-0.5 hover:bg-slate-50"
        style={{ paddingLeft: depth * 12 }}
      >
        <button
          onClick={() => setOpen((v) => !v)}
          className="w-4 text-xs text-slate-500"
        >
          {hasChildren ? (open ? "▾" : "▸") : "·"}
        </button>
        <Link
          to="/records/$id"
          params={{ id: node.id }}
          className={`flex flex-1 items-center justify-between text-sm ${
            node.isPrimary ? "" : "text-slate-400"
          }`}
        >
          <span className="truncate">
            <span className="mr-1 text-[10px] text-slate-400">
              [{node.type === "PROJECT" ? "P" : "A"}]
            </span>
            {node.title}
          </span>
          {node.recordTags.length > 0 && (
            <TagBadges
              tags={node.recordTags.map((rt) => ({
                name: rt.tag.name,
                color: rt.tag.color,
              }))}
            />
          )}
        </Link>
      </div>
      {open && hasChildren && (
        <ul className="space-y-1">
          {node.children.map((c) => (
            <TreeNode key={c.id} node={c} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
};
