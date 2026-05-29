import { clsx } from "clsx";
import type React from "react";
import { KIND_STYLES } from "@/lib/domain/kind";
import type { Kind } from "@/lib/domain/kind";
import { KindIcon } from "@/components/icons/Icon";

/**
 * アクティビティの kind を視覚的なバッジとして表示する。
 * kindId が KIND_STYLES に存在しない場合は null を返す。
 */
export function KindBadge({
  kindId,
  size = "md",
}: {
  kindId: string;
  size?: "sm" | "md";
}): React.ReactElement | null {
  const k = KIND_STYLES[kindId as Kind];
  if (!k) return null;

  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 font-medium rounded-md",
        size === "sm" ? "py-0.5 pl-1.5 pr-2 text-xs" : "py-1 pl-2 pr-2.5 text-xs",
      )}
      style={{ background: k.soft, color: k.textColor }}
    >
      <KindIcon kindId={kindId} size={size === "sm" ? 12 : 13} />
      <span>{k.label}</span>
    </span>
  );
}

/**
 * 複数の kindId バッジを横並びで表示するリスト。
 * max を指定すると超過分は省略して "+N" バッジを表示する。
 */
export function KindBadgeList({
  kindIds,
  size = "md",
  max,
}: {
  kindIds: string[];
  size?: "sm" | "md";
  max?: number;
}): React.ReactElement | null {
  if (kindIds.length === 0) return null;

  const visible = max !== undefined ? kindIds.slice(0, max) : kindIds;
  const overflowCount = max !== undefined ? kindIds.length - max : 0;

  return (
    <span className="inline-flex flex-wrap gap-1">
      {visible.map((id) => (
        <KindBadge key={id} kindId={id} size={size} />
      ))}
      {overflowCount > 0 && (
        <span
          className={clsx(
            "inline-flex items-center font-medium text-text-tertiary bg-surface-sunken rounded-md",
            size === "sm" ? "text-xs py-0.5 px-2" : "text-xs py-1 px-2.5",
          )}
        >
          +{overflowCount}
        </span>
      )}
    </span>
  );
}

/**
 * 重要度レベルが "high" のときに "HIGH" ラベルを表示する。
 * "high" 以外は null を返す。
 */
export function ImportancePill({
  level,
}: {
  level: string;
}): React.ReactElement | null {
  if (level !== "high") return null;

  return (
    <span className="text-xs font-semibold tracking-[.14em] text-[#B83A2C] bg-red-50 py-0.5 px-2 rounded-md">
      HIGH
    </span>
  );
}

/**
 * プロジェクトのカラートークンを使ったサブバッジ。
 * project.color は CSS トークンキー（"life", "kam", "home", "univ", "sd"）を想定する。
 */
export function ProjectSubBadge({
  project,
  size = "md",
}: {
  project: { color: string; title: string };
  size?: "sm" | "md";
}): React.ReactElement | null {
  if (!project.color || !project.title) return null;

  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 font-medium rounded-md",
        size === "sm" ? "py-0.5 pl-1 pr-2 text-xs" : "py-0.5 pl-1.5 pr-2 text-xs",
      )}
      style={{
        background: `var(--proj-${project.color}-soft)`,
        color: `var(--proj-${project.color}-text)`,
      }}
    >
      <span
        className="w-2 h-2 rounded-sm shrink-0"
        style={{ background: `var(--proj-${project.color})` }}
      />
      {project.title}
    </span>
  );
}
