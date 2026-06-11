import type React from "react";
import { IconPlus } from "@/components/icons/Icon";
import { ProjectIcon } from "@/components/icons/Icon";
import { formatTime, durationLabel } from "@/lib/formatters";
import type { Project } from "@/lib/domain/types";

/** ProjectHeading コンポーネントのプロパティ。 */
export interface ProjectHeadingProps {
  /**
   * 表示するプロジェクト。null の場合は「未指定」ラベルのカードを表示する（新規⑭）。
   * 旧仕様（新規②）では null のとき何も表示しなかったが、第4弾要件「新規⑭」で方針変更。
   */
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
 * project が null（プロジェクト未指定）の場合は「未指定」ラベルのニュートラル（グレー系）カードを表示する
 * （新規⑭: 第4弾で旧・新規②の方針を変更。プロジェクト無しアクティビティにも見出しを出す）。
 * project がある場合はプロジェクトカラーを用いたヘッダーブロックを表示する。
 * いずれもカード下端に下線（border-b）を引く（新規⑬）。
 */
export function ProjectHeading({
  project,
  startedAt,
  endedAt,
  payTotal,
  onAddSub,
}: ProjectHeadingProps): React.ReactElement {
  // プロジェクト未指定: ニュートラル（グレー系）の「未指定」カードを表示（新規⑭）
  if (!project) {
    return (
      <div className="pt-1 pb-1.5">
        <div
          data-testid="project-heading-card"
          className="rounded-sm p-2 flex items-center gap-2.5 overflow-hidden border-b border-border"
          style={{
            background: "var(--surface-sunken)",
            border: "1px solid var(--border)",
            borderBottom: "2px solid var(--border)",
          }}
        >
          {/* 汎用アイコン（プロジェクト未指定） */}
          <span
            className="w-7 h-7 rounded-md shrink-0 inline-flex items-center justify-center"
            style={{
              background: "var(--surface-raised)",
              color: "var(--text-tertiary)",
            }}
          >
            <ProjectIcon name="sparkle" size={15} />
          </span>

          {/* タイトルと時刻メタ */}
          <div className="min-w-0 flex-1">
            <div
              className="font-semibold overflow-hidden text-ellipsis whitespace-nowrap"
              style={{ fontSize: 13, color: "var(--text-secondary)" }}
            >
              未指定
            </div>
            <div
              className="flex items-center gap-1 mt-0.5 opacity-80"
              style={{ fontSize: 10.5, color: "var(--text-tertiary)" }}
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
          {/* projectId が無いため onAddSub ボタンは非表示（新規⑭） */}
        </div>
      </div>
    );
  }

  const col = `var(--proj-${project.color})`;
  const soft = `var(--proj-${project.color}-soft)`;
  const text = `var(--proj-${project.color}-text)`;

  return (
    <div className="pt-1 pb-1.5">
      <div
        data-testid="project-heading-card"
        className="rounded-sm p-2 flex items-center gap-2.5 overflow-hidden border-b"
        style={{
          background: soft,
          border: `1px solid ${col}28`,
          borderBottom: `2px solid ${col}`,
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

        {/* サブアクティビティ追加ボタン（projectId がある場合のみ表示・新規⑭） */}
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
