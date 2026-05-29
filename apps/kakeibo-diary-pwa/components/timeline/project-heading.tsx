import type React from "react";
import { IconPlus } from "@/components/icons/Icon";
import { ProjectIcon } from "@/components/icons/Icon";
import { formatTime, durationLabel } from "@/lib/formatters";
import type { Project } from "@/lib/domain/types";

/** ProjectHeading コンポーネントのプロパティ。 */
export interface ProjectHeadingProps {
  /** 表示するプロジェクト。null の場合は「未分類」区切り線を表示する。 */
  project: Project | null;
  /** このブロックの開始時刻（ISO 文字列）。 */
  startedAt: string;
  /** このブロックの終了時刻（ISO 文字列）。 */
  endedAt: string;
  /** このブロック内の支払い合計。 */
  payTotal: number;
  /** サブアクティビティ追加ボタンのコールバック。 */
  onAddSub?: (projectId: string) => void;
}

/**
 * タイムラインのプロジェクトグループ見出し。
 * project が null の場合は「未分類」の区切り線を表示する。
 * それ以外の場合はプロジェクトカラーを用いたヘッダーブロックを表示する。
 */
export function ProjectHeading({
  project,
  startedAt,
  endedAt,
  payTotal,
  onAddSub,
}: ProjectHeadingProps): React.ReactElement {
  // 未分類ブロック
  if (!project) {
    return (
      <div className="flex items-center gap-2.5 pt-4 pb-2 text-text-tertiary tracking-[.12em]" style={{ fontSize: 10.5 }}>
        <span className="flex-1 h-px bg-border" />
        <span>未分類</span>
        <span className="flex-1 h-px bg-border" />
      </div>
    );
  }

  const col = `var(--proj-${project.color})`;
  const soft = `var(--proj-${project.color}-soft)`;
  const text = `var(--proj-${project.color}-text)`;

  return (
    <div className="ml-4 pt-1 pb-1.5">
      <div
        className="rounded-sm p-2 flex items-center gap-2.5 overflow-hidden"
        style={{
          background: soft,
          border: `1px solid ${col}28`,
        }}
      >
        {/* プロジェクトアイコン */}
        <span
          className="w-7 h-7 rounded-md shrink-0 inline-flex items-center justify-center"
          style={{
            background: `${col}22`,
            color: text,
          }}
        >
          <ProjectIcon name={project.icon ?? "sparkle"} size={15} />
        </span>

        {/* タイトルと時刻メタ */}
        <div className="min-w-0 flex-1">
          <div
            className="font-semibold overflow-hidden text-ellipsis whitespace-nowrap"
            style={{ fontSize: 13, color: text }}
          >
            {project.title}
          </div>
          <div
            className="flex items-center gap-1 mt-0.5 opacity-80"
            style={{ fontSize: 10.5, color: text }}
          >
            <span>
              {formatTime(startedAt)}–{formatTime(endedAt)}
            </span>
            <span>·</span>
            <span>{durationLabel(startedAt, endedAt)}</span>
            {payTotal > 0 && (
              <>
                <span>·</span>
                <span>¥{payTotal.toLocaleString()}</span>
              </>
            )}
          </div>
        </div>

        {/* サブアクティビティ追加ボタン */}
        <button
          type="button"
          onClick={() => onAddSub?.(project.id)}
          className="w-7 h-7 rounded-md shrink-0 inline-flex items-center justify-center cursor-pointer"
          style={{
            background: `${col}18`,
            color: text,
            border: `1px solid ${col}44`,
          }}
          aria-label={`${project.title}にサブアクティビティを追加`}
        >
          <IconPlus size={13} />
        </button>
      </div>
    </div>
  );
}
