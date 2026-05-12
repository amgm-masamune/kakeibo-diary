import * as React from "react";
import { Badge } from "../ui/Badge";
import { formatTime, yen } from "../../lib/utils";
import type { RecordWithRelations } from "./types";

interface Activity extends RecordWithRelations {}

interface Props {
  activities: Activity[];
  /** Build a tree by parentId where the daily itself is the implicit root. */
  dailyId: string | null;
  editMode: boolean;
  onSelect: (record: Activity) => void;
  onAddChild: (parent: Activity) => void;
  onAddNext: (after: Activity) => void;
  onAddRoot: () => void;
}

interface TreeNode {
  record: Activity;
  children: TreeNode[];
}

function buildTree(activities: Activity[], dailyId: string | null): TreeNode[] {
  const byId = new Map<string, TreeNode>();
  activities.forEach((a) => byId.set(a.id, { record: a, children: [] }));
  const roots: TreeNode[] = [];
  activities.forEach((a) => {
    const node = byId.get(a.id)!;
    const parentId = a.parent?.id ?? null;
    if (parentId && parentId !== dailyId && byId.has(parentId)) {
      byId.get(parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  });
  const sortFn = (a: TreeNode, b: TreeNode) => {
    const ta = a.record.startAt ? new Date(a.record.startAt).getTime() : 0;
    const tb = b.record.startAt ? new Date(b.record.startAt).getTime() : 0;
    return ta - tb;
  };
  const sortRec = (ns: TreeNode[]) => {
    ns.sort(sortFn);
    ns.forEach((n) => sortRec(n.children));
  };
  sortRec(roots);
  return roots;
}

const sumPayments = (n: TreeNode): number => {
  if (n.record.payments.length > 0) {
    return n.record.payments.reduce((s, p) => s + p.amount, 0);
  }
  return n.children.reduce((s, c) => s + sumPayments(c), 0);
};

export const Timeline: React.FC<Props> = ({
  activities,
  dailyId,
  editMode,
  onSelect,
  onAddChild,
  onAddNext,
  onAddRoot,
}) => {
  const tree = buildTree(activities, dailyId);

  return (
    <div className="relative px-3 py-2">
      {/* hour gridlines (06:00–24:00 simplified) */}
      <div className="absolute inset-x-0 top-0 -z-10 h-full">
        {Array.from({ length: 24 }).map((_, h) => (
          <div
            key={h}
            className="flex items-center border-t border-dashed border-slate-100"
            style={{ height: 24 }}
          >
            <span className="ml-1 text-[9px] text-slate-300">
              {String(h).padStart(2, "0")}
            </span>
          </div>
        ))}
      </div>
      {tree.length === 0 && (
        <div className="py-6 text-center text-sm text-slate-500">
          この日のアクティビティはまだありません。
        </div>
      )}
      <ul className="space-y-1">
        {tree.map((node, idx) => (
          <TimelineNode
            key={node.record.id}
            node={node}
            depth={0}
            editMode={editMode}
            onSelect={onSelect}
            onAddChild={onAddChild}
            onAddNext={onAddNext}
            isLast={idx === tree.length - 1}
          />
        ))}
        {editMode && (
          <li>
            <button
              onClick={onAddRoot}
              className="my-1 ml-1 inline-flex items-center gap-1 rounded-full border border-dashed border-slate-400 px-2 py-0.5 text-xs text-slate-500 hover:bg-slate-100"
            >
              + 新規アクティビティ
            </button>
          </li>
        )}
      </ul>
    </div>
  );
};

const TimelineNode: React.FC<{
  node: TreeNode;
  depth: number;
  editMode: boolean;
  onSelect: (record: Activity) => void;
  onAddChild: (parent: Activity) => void;
  onAddNext: (after: Activity) => void;
  isLast: boolean;
}> = ({ node, depth, editMode, onSelect, onAddChild, onAddNext, isLast }) => {
  const total = sumPayments(node);
  const r = node.record;
  return (
    <li>
      <button
        onClick={() => onSelect(r)}
        className={`w-full rounded-md border px-2 py-1 text-left ${
          r.isPrimary
            ? "border-slate-200 bg-white"
            : "border-slate-100 bg-slate-50 opacity-60"
        }`}
        style={{ marginLeft: depth * 16 }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400">
                {formatTime(r.startAt)}
                {r.endAt ? `–${formatTime(r.endAt)}` : ""}
              </span>
              <span className="truncate text-sm font-medium">{r.title}</span>
            </div>
            {r.recordTags.length > 0 && (
              <div className="mt-0.5 flex gap-1">
                {r.recordTags.slice(0, 3).map((rt) => (
                  <Badge key={rt.tag.id} color={rt.tag.color}>
                    {rt.tag.name}
                  </Badge>
                ))}
              </div>
            )}
          </div>
          {total > 0 && (
            <span className="text-xs font-medium text-amber-700">{yen(total)}</span>
          )}
        </div>
      </button>

      {/* nested children */}
      {node.children.length > 0 && (
        <ul className="mt-1 space-y-1">
          {node.children.map((c, i) => (
            <TimelineNode
              key={c.record.id}
              node={c}
              depth={depth + 1}
              editMode={editMode}
              onSelect={onSelect}
              onAddChild={onAddChild}
              onAddNext={onAddNext}
              isLast={i === node.children.length - 1}
            />
          ))}
        </ul>
      )}

      {editMode && (
        <div
          className="mt-1 flex gap-2"
          style={{ marginLeft: depth * 16 + 12 }}
        >
          <button
            onClick={() => onAddChild(r)}
            className="rounded-full border border-dashed border-slate-300 px-2 py-0.5 text-[10px] text-slate-500 hover:bg-slate-100"
          >
            + サブ
          </button>
          <button
            onClick={() => onAddNext(r)}
            className="rounded-full border border-dashed border-slate-300 px-2 py-0.5 text-[10px] text-slate-500 hover:bg-slate-100"
          >
            + 次
          </button>
        </div>
      )}
    </li>
  );
};
