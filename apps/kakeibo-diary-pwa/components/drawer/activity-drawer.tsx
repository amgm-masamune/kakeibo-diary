"use client";

import { useRef } from "react";
import type React from "react";
import { useAtom } from "jotai";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { KindBadgeList, ImportancePill, ProjectSubBadge } from "@/components/ui/kind-badge";
import { TimeBar } from "@/components/ui/time-bar";
import {
  IconAddNext,
  IconAddChild,
  IconArrowUp,
  IconArrowDown,
  IconEdit,
} from "@/components/icons/icon";
import { drawerActivityAtom } from "@/state/ui";
import { inferKind, KIND_STYLES } from "@/lib/domain/kind";
import { formatYen } from "@/lib/formatters";
import { completeActivity } from "@/lib/db/activities";
import type { Activity, ActivityType, Project } from "@/lib/domain/types";

interface ActivityDrawerProps {
  activityTypesById: Map<string, ActivityType>;
  projectsById: Map<string, Project>;
  paymentLabelsById: Map<string, { id: string; name: string }>;
  /** 将来拡張用 — 現時点では未使用。 */
  tagsById?: Map<string, unknown>;
}

interface ActionBtnProps {
  icon: React.ReactElement;
  label: string;
  onClick?: () => void;
}

/** アクション列の縦並びボタン。 */
function ActionBtn({ icon, label, onClick }: ActionBtnProps): React.ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-md bg-surface-sunken text-text-secondary cursor-pointer min-w-[52px] border-0"
    >
      {icon}
      <span className="text-[10px] font-medium leading-none">{label}</span>
    </button>
  );
}

/**
 * アクティビティの概要をボトムシートで表示するドロワー。
 * `drawerActivityAtom` が非 null のとき開く。
 * 閉じアニメーション中もコンテンツを保持するため、最後の activity を ref でキャッシュする。
 */
export function ActivityDrawer({
  activityTypesById,
  projectsById,
  paymentLabelsById,
}: ActivityDrawerProps): React.ReactElement {
  const [activity, setActivity] = useAtom(drawerActivityAtom);
  const router = useRouter();

  // 閉じアニメーション中にコンテンツが消えないよう、最後の非 null 値をキャッシュする
  const lastActivityRef = useRef<Activity | null>(null);
  if (activity !== null) {
    lastActivityRef.current = activity;
  }
  const displayActivity = activity ?? lastActivityRef.current;

  function handleClose(): void {
    setActivity(null);
  }

  async function handleComplete(): Promise<void> {
    if (!displayActivity) return;
    await completeActivity(displayActivity.id, new Date().toISOString());
    setActivity(null);
  }

  function handleOpenDetail(): void {
    if (!displayActivity) return;
    router.push(`/activities/${displayActivity.id}`);
    handleClose();
  }

  function handleEdit(): void {
    if (!displayActivity) return;
    router.push(`/activities/${displayActivity.id}/edit`);
    handleClose();
  }

  const isOpen = activity !== null;
  const a = displayActivity;

  if (!a) {
    // まだ一度も開かれていない場合は空のシートを返す
    return <BottomSheet open={false} onClose={handleClose} />;
  }

  const typeName = a.typeId ? activityTypesById.get(a.typeId)?.name : undefined;
  const kind = inferKind(typeName);
  const kindStyle = KIND_STYLES[kind];
  const barColor = kindStyle?.color ?? "var(--border-strong)";

  const kindIds = kind !== "rest" ? [kind] : [];

  const primaryProject = a.projectIds[0] ? projectsById.get(a.projectIds[0]) : undefined;
  const crossProjects = a.projectIds
    .slice(1)
    .map((pid) => projectsById.get(pid))
    .filter((p): p is Project => p !== undefined);

  const paymentTotal = a.payments.reduce((sum, p) => sum + p.amount, 0);
  const isOngoing = a.endedAt === null;

  return (
    <BottomSheet open={isOpen} onClose={handleClose}>
      {/* Kind color accent bar */}
      <div className="h-1.5 mb-3" style={{ background: barColor }} />

      <div className="px-[18px]">
        {/* Badges row */}
        <div className="flex items-center gap-1.5 flex-wrap mb-2">
          {kindIds.length > 0 && <KindBadgeList kindIds={kindIds} size="md" max={5} />}
          {primaryProject && <ProjectSubBadge project={primaryProject} size="md" />}
          {crossProjects.map((p) => (
            <ProjectSubBadge key={p.id} project={p} size="md" />
          ))}
          {a.importance === "high" && <ImportancePill level="high" />}
          {isOngoing && (
            <span className="text-[10px] font-semibold tracking-[.08em] text-accent-600 bg-accent-100 py-0.5 px-[7px] rounded">
              進行中
            </span>
          )}
        </div>

        {/* Title */}
        <h2 className="mt-0.5 mb-2 text-[21px] font-bold leading-[1.32] text-text-primary">
          {a.title || "（無題）"}
        </h2>

        {/* Time bar */}
        <TimeBar startedAt={a.startedAt} endedAt={a.endedAt} />

        {/* Body / note */}
        {a.body && (
          <div className="mt-3 px-3 py-2.5 bg-surface-sunken rounded-md text-[13px] leading-[1.65] text-text-secondary whitespace-pre-wrap">
            {a.body}
          </div>
        )}

        {/* Payment summary */}
        {paymentTotal > 0 && (
          <div className="mt-3">
            <div className="text-[10px] font-semibold tracking-[.14em] text-text-tertiary mb-1.5 uppercase">
              支払い
            </div>
            <div className="bg-surface-sunken border border-border rounded-md px-3 py-2">
              {a.payments.map((p, i) => {
                const label = p.labelId ? paymentLabelsById.get(p.labelId) : null;
                return (
                  <div
                    key={i}
                    className={clsx(
                      "flex justify-between py-1",
                      i < a.payments.length - 1 && "border-b border-dashed border-border",
                    )}
                  >
                    <span className="text-[13px] font-medium">
                      {label?.name ?? "未分類"}
                    </span>
                    <span className="font-mono font-medium text-[13px]">
                      {formatYen(p.amount)}
                    </span>
                  </div>
                );
              })}
              <div className="flex justify-between pt-1.5 mt-1 border-t border-border-strong">
                <span className="text-[11px] font-medium tracking-[.08em]">合計</span>
                <span className="font-mono font-semibold text-[15px]">
                  {formatYen(paymentTotal)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Action buttons row */}
      <div className="flex justify-between px-3 pt-3.5 pb-1.5 mx-1.5 mt-3.5 border-t border-border">
        <ActionBtn icon={<IconAddNext size={18} />} label="次に追加" />
        <ActionBtn icon={<IconAddChild size={18} />} label="子を追加" />
        <ActionBtn icon={<IconArrowUp size={18} />} label="上へ" />
        <ActionBtn icon={<IconArrowDown size={18} />} label="下へ" />
        <ActionBtn icon={<IconEdit size={18} />} label="編集" onClick={handleEdit} />
      </div>

      {/* Primary CTAs */}
      <div className="flex gap-2 px-[18px] pt-2.5 pb-1">
        {isOngoing && (
          <button
            type="button"
            onClick={() => void handleComplete()}
            className="flex-1 py-[11px] rounded-md bg-gradient-accent text-white font-semibold text-[14px] border-0 cursor-pointer shadow-accent"
          >
            完了する
          </button>
        )}
        <button
          type="button"
          onClick={handleOpenDetail}
          className={clsx(
            "py-[11px] rounded-md bg-surface-sunken border border-border text-text-primary font-medium text-[14px] cursor-pointer",
            isOngoing ? "flex-1" : "flex-[2]",
          )}
        >
          詳細を開く
        </button>
      </div>

      {/* Bottom padding */}
      <div className="h-2" />
    </BottomSheet>
  );
}
