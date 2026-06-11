import type React from "react";
import { clsx } from "clsx";
import { KindBadgeList, ImportancePill, ProjectSubBadge } from "@/components/ui/kind-badge";
import { inferKind, KIND_STYLES } from "@/lib/domain/kind";
import { formatTime, durationLabel } from "@/lib/formatters";
import type { Activity, ActivityType, Project } from "@/lib/domain/types";

/** ActivityCard コンポーネントのプロパティ。 */
export interface ActivityCardProps {
  activity: Activity;
  /** typeId から解決されたアクティビティタイプ。 */
  type?: ActivityType;
  /** projectIds[0] から解決されたプライマリプロジェクト。 */
  primaryProject?: Project;
  /** projectIds[1..] から解決されたクロスプロジェクト一覧。 */
  crossProjects: Project[];
  /** 重要度の背景色を表示するか。 */
  showImportance?: boolean;
  /** 子アクティビティの支払い合計（親カードで合算表示するため）。 */
  childPaymentTotal?: number;
  /** カードクリック時のコールバック。 */
  onOpen: (id: string) => void;
  /**
   * 子（サブ）アクティビティの描画ノード。指定するとカードの**内側**に表示する
   * （要件「サブアクティビティは親アクティビティのカードの中に表示する」新規③）。
   * カードは button ではなく role="button" の div として描画され、子要素のクリックは
   * 親へ伝播させない（子のドロワーが開く）。
   */
  children?: React.ReactNode;
}

/** minutes-since-midnight を ISO 文字列から求める。 */
function isoToMins(iso: string): number {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
}

/**
 * タイムラインの1行を表すアクティビティカード。
 * kindBar（左端のカラーバー）・時刻・badges・タイトル・本文・支払いを表示する。
 */
export function ActivityCard({
  activity,
  type,
  crossProjects,
  showImportance = false,
  childPaymentTotal = 0,
  onOpen,
  children,
}: ActivityCardProps): React.ReactElement {
  const kind = inferKind(type?.name);
  const kindStyle = KIND_STYLES[kind];
  const barColor = kindStyle?.color ?? "var(--kind-default)";
  // 種類が「無し」（kind="none"）の場合はバッジを表示しない（バグ⑦）
  const kindIds = kind === "none" ? [] : [kind];

  const selfPaymentTotal = activity.payments.reduce((s, p) => s + p.amount, 0);
  const paymentTotal = selfPaymentTotal + childPaymentTotal;
  const hasChildPayments = childPaymentTotal > 0;
  const ongoing = activity.endedAt === null;

  const startMins = isoToMins(activity.startedAt);
  const endMins = activity.endedAt ? isoToMins(activity.endedAt) : null;

  /** 重要度に応じた背景色クラスを返す。 */
  function getBgStyle(): React.CSSProperties {
    if (showImportance && activity.importance === "low") {
      return { background: "var(--imp-low-bg)" };
    }
    if (activity.importance === "high") {
      return { background: "var(--imp-high-bg)" };
    }
    return { background: "var(--surface)" };
  }

  function handleMouseEnter(e: React.MouseEvent<HTMLDivElement>): void {
    e.currentTarget.style.transform = "translateY(-1px)";
    e.currentTarget.style.boxShadow = "var(--shadow-md)";
  }

  function handleMouseLeave(e: React.MouseEvent<HTMLDivElement>): void {
    e.currentTarget.style.transform = "";
    e.currentTarget.style.boxShadow = "var(--shadow-sm)";
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>): void {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onOpen(activity.id);
    }
  }

  // 子（サブ）アクティビティを内側に持つカードは button 入れ子を避けるため div(role=button) で描画する。
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(activity.id)}
      onKeyDown={handleKeyDown}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="fadeUp w-full text-left cursor-pointer border border-border rounded-md shadow-sm relative overflow-hidden block"
      style={{
        ...getBgStyle(),
        padding: "10px 14px 11px 18px",
        transition: `transform var(--duration-fast) var(--ease-out), box-shadow var(--duration-base) var(--ease-out)`,
      }}
      data-time-start={startMins}
      data-time-end={endMins ?? startMins}
    >
      {/* 左端のkindカラーバー */}
      <span
        className="absolute top-2 bottom-2 rounded-full"
        style={{
          left: 6,
          width: 3,
          background: barColor,
        }}
      />

      {/* Row 1: 時刻 + 時間 + バッジ + 重要度 */}
      <div className="flex items-center gap-2 flex-wrap mb-1">
        <span className="font-mono text-xs font-medium text-text-secondary">
          {formatTime(activity.startedAt)}
          {"–"}
          {activity.endedAt !== null ? formatTime(activity.endedAt) : "…"}
        </span>
        <span className="text-text-tertiary text-xs">·</span>
        <span className="text-xs text-text-secondary">
          {durationLabel(activity.startedAt, activity.endedAt)}
        </span>
        <KindBadgeList kindIds={kindIds} size="sm" />
        {crossProjects.map((p) => (
          <ProjectSubBadge key={p.id} project={p} size="sm" />
        ))}
        {activity.importance === "high" && <ImportancePill level="high" />}
        {ongoing && (
          <span
            className="ripple ml-auto text-status-warning font-medium"
            style={{ fontSize: 10.5 }}
          >
            進行中
          </span>
        )}
      </div>

      {/* Row 2: タイトル */}
      <h3
        className={clsx(
          "mt-0.5 font-medium text-text-primary overflow-hidden",
          "[display:-webkit-box] [-webkit-line-clamp:2] [-webkit-box-orient:vertical]",
        )}
        style={{ fontSize: 14.5, lineHeight: 1.45 }}
      >
        {activity.title}
      </h3>

      {/* Row 3: 本文（body） */}
      {activity.body && (
        <p
          className={clsx(
            "mt-1.5 text-xs leading-relaxed text-text-secondary overflow-hidden whitespace-pre-line",
            "[display:-webkit-box] [-webkit-line-clamp:3] [-webkit-box-orient:vertical]",
          )}
        >
          {activity.body}
        </p>
      )}

      {/* Row 4: 支払い合計 */}
      {paymentTotal > 0 && (
        <div className="flex justify-end items-baseline gap-0.5 mt-1.5">
          {hasChildPayments && (
            <span className="text-text-tertiary" style={{ fontSize: 9.5 }}>合計</span>
          )}
          <span className="text-xs font-medium text-text-secondary">
            ¥{paymentTotal.toLocaleString()}
          </span>
        </div>
      )}

      {/* 子（サブ）アクティビティ — カードの内側に表示（新規③）。
          クリックは親へ伝播させず、子自身のドロワーを開く。 */}
      {children && (
        <div onClick={(e) => e.stopPropagation()} role="presentation">
          {children}
        </div>
      )}
    </div>
  );
}
