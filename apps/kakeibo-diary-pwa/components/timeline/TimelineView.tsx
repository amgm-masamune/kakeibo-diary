"use client";
import { useMemo } from "react";
import { useAtomValue } from "jotai";
import type {
  Activity,
  ActivityType,
  PaymentLabel,
  Project,
  Tag,
} from "@/lib/domain/types";
import { buildTimelinePlan } from "@/lib/domain/timeline-plan";
import { sumAmounts } from "@/lib/domain/payment-aggregation";
import { showProjectHeaderAtom } from "@/state/ui";
import { inferKind } from "@/lib/domain/kind";
import { minutesBetween } from "@/lib/formatters";
import { ActivityCard } from "./ActivityCard";
import { ProjectHeader } from "./ProjectHeader";
import { TimeGap } from "./TimeGap";

export interface TimelineViewProps {
  activities: Activity[];
  activityTypesById: Map<string, ActivityType>;
  projectsById: Map<string, Project>;
  paymentLabelsById?: Map<string, PaymentLabel>;
  tagsById?: Map<string, Tag>;
  onSelectActivity?: (a: Activity) => void;
  onIndentIn?: (a: Activity) => void;
  onIndentOut?: (a: Activity) => void;
}

export function TimelineView({
  activities,
  activityTypesById,
  projectsById,
  paymentLabelsById,
  tagsById,
  onSelectActivity,
  onIndentIn,
  onIndentOut,
}: TimelineViewProps) {
  const showProjectHeader = useAtomValue(showProjectHeaderAtom);
  const plan = useMemo(
    () => buildTimelinePlan({ activities, showProjectHeader }),
    [activities, showProjectHeader],
  );

  if (plan.length === 0) {
    return (
      <div className="px-4 py-12 text-center text-ink-4 text-body-sm">
        まだアクティビティがありません。下の「＋」から記録を始めましょう。
      </div>
    );
  }

  return (
    <ol className="px-4 pb-4 space-y-2">
      {plan.map((node, i) => {
        if (node.type === "projectHeader") {
          const project = projectsById.get(node.projectId);
          if (!project) return null;
          const firstStart = node.items.reduce((min, a) => a.startedAt < min ? a.startedAt : min, node.items[0].startedAt);
          const lastEnd = node.items.reduce((max, a) => {
            const v = a.endedAt ?? a.startedAt;
            return v > max ? v : max;
          }, node.items[0].endedAt ?? node.items[0].startedAt);
          const totalMin = minutesBetween(firstStart, lastEnd);

          const payments = node.items.flatMap((a) => a.payments);
          const paymentTotal = payments.reduce((s, p) => s + p.amount, 0);
          const byLabel = new Map<string, number>();
          for (const p of payments) {
            if (!p.labelId) continue;
            byLabel.set(p.labelId, (byLabel.get(p.labelId) ?? 0) + p.amount);
          }
          const payByLabel = paymentLabelsById
            ? [...byLabel.entries()]
                .map(([id, amount]) => {
                  const label = paymentLabelsById.get(id);
                  return label ? { label, amount } : null;
                })
                .filter((x): x is { label: PaymentLabel; amount: number } => x !== null)
            : [];

          return (
            <li key={`ph-${i}`}>
              <ProjectHeader
                project={project}
                fromIso={firstStart}
                toIso={lastEnd}
                totalMinutes={totalMin}
                paymentTotal={paymentTotal}
                payByLabel={payByLabel}
              />
            </li>
          );
        }
        if (node.type === "gap") {
          return (
            <li key={`gap-${i}`}>
              <TimeGap fromIso={node.fromIso} toIso={node.toIso} />
            </li>
          );
        }
        const a = node.activity;
        const type = a.typeId ? activityTypesById.get(a.typeId) : undefined;
        const kind = inferKind(type?.name);
        const paymentTotal = sumAmounts(a.payments);
        const tags = tagsById
          ? a.tagIds.map((id) => tagsById.get(id)).filter((t): t is Tag => t !== undefined)
          : [];
        return (
          <li key={a.id}>
            <ActivityCard
              activity={a}
              kind={kind}
              depth={node.depth}
              paymentTotal={paymentTotal}
              tags={tags}
              isFirstRoot={node.isFirstRoot}
              isLastRoot={node.isLastRoot}
              onSelect={onSelectActivity}
              onIndentIn={onIndentIn}
              onIndentOut={onIndentOut}
            />
          </li>
        );
      })}
    </ol>
  );
}
