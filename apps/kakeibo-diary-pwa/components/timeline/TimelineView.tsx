"use client";

import React, { useRef, useLayoutEffect, useState } from "react";
import { ActivityCard } from "./activity-card";
import { EventMarker } from "./event-marker";
import { ProjectHeading } from "./project-heading";
import { formatTime } from "@/lib/formatters";
import type { Activity, ActivityId, ActivityType, Project, Tag } from "@/lib/domain/types";

// ── レイアウト定数 ──────────────────────────────────────────────
const HOUR_GUTTER = 32;
const CARD_LEFT = 16;
const CHILD_INDENT = 20;
const MIN_HOUR_GAP_PX = 22;

/** TimelineView コンポーネントのプロパティ。 */
export interface TimelineViewProps {
  /** この daily 内のすべてのアクティビティ（root + children）。 */
  activities: Activity[];
  /** アクティビティタイプのルックアップマップ。 */
  activityTypesById: Map<string, ActivityType>;
  /** プロジェクトのルックアップマップ。 */
  projectsById: Map<string, Project>;
  /** 支払いラベルのルックアップマップ。 */
  paymentLabelsById: Map<string, { id: string; name: string; color: string | null }>;
  /** タグのルックアップマップ。 */
  tagsById: Map<string, Tag>;
  /** プロジェクトヘッダーを表示するか。 */
  showProjectHeader?: boolean;
  /** アクティビティ選択時のコールバック。 */
  onSelectActivity: (activity: Activity) => void;
  /** サブアクティビティ追加時のコールバック。 */
  onAddSub?: (projectId: string) => void;
  /** 時間ルールオーバーレイを表示するか（デフォルト: true）。 */
  showHourRules?: boolean;
}

// ── 型定義 ──────────────────────────────────────────────────────

interface ProjectBlock {
  kind: "project";
  projectId: string | null;
  items: Activity[];
}

interface EventBlock {
  kind: "event";
  activity: Activity;
}

type TimelineBlock = ProjectBlock | EventBlock;

interface HourPosition {
  hour: number;
  top: number;
}

// ── ユーティリティ関数 ───────────────────────────────────────────

function isSleepEvent(activity: Activity, activityTypesById: Map<string, ActivityType>): boolean {
  if (!activity.typeId) return false;
  const type = activityTypesById.get(activity.typeId);
  return type?.isSleep ?? false;
}

function buildBlocks(
  activities: Activity[],
  activityTypesById: Map<string, ActivityType>,
): TimelineBlock[] {
  const blocks: TimelineBlock[] = [];
  let current: ProjectBlock | null = null;

  for (const activity of activities) {
    if (isSleepEvent(activity, activityTypesById)) {
      if (current) {
        blocks.push(current);
        current = null;
      }
      blocks.push({ kind: "event", activity });
      continue;
    }

    const projectId = activity.projectIds[0] ?? null;

    if (!current || current.projectId !== projectId) {
      if (current) blocks.push(current);
      current = { kind: "project", projectId, items: [] };
    }
    current.items.push(activity);
  }

  if (current) blocks.push(current);
  return blocks;
}

/**
 * ギャップの高さ（px）を計算する。
 */
function gapHeight(prevEndMin: number, nextStartMin: number): number {
  const gap = nextStartMin - prevEndMin;
  if (gap <= 25) return 0;
  const firstHr = Math.ceil((prevEndMin + 1) / 60);
  const lastHr = Math.floor((nextStartMin - 1) / 60);
  const hourCount = Math.max(0, lastHr - firstHr + 1);
  const fromHours = hourCount * 32 + 6;
  const fromTime = Math.round((gap / 60) * 18);
  return Math.max(fromHours, fromTime);
}

/** ISO 文字列を分換算（0時基点）する。 */
function isoToMinsAbsolute(iso: string): number {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
}

// ── 時間ルールオーバーレイ ───────────────────────────────────────

interface HourRulesOverlayProps {
  positions: HourPosition[];
}

function HourRulesOverlay({ positions }: HourRulesOverlayProps): React.ReactElement | null {
  if (positions.length === 0) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-0">
      {positions.map(({ hour, top }) => (
        <div
          key={hour}
          className="absolute left-0 right-0 flex items-center gap-1"
          style={{ top }}
        >
          <span
            className="font-mono text-text-tertiary text-right pr-1.5 shrink-0 leading-none"
            style={{ width: HOUR_GUTTER, fontSize: 10 }}
          >
            {String(hour % 24).padStart(2, "0")}:00
          </span>
          <span
            className="flex-1 opacity-60"
            style={{ borderTop: "1px dashed var(--border)" }}
          />
        </div>
      ))}
    </div>
  );
}

// ── メインコンポーネント ─────────────────────────────────────────

/**
 * アクティビティのタイムラインビュー。
 * プロジェクトブロック・起床/就寝イベント・時間ルールを合成して表示する。
 * daily が不要なシンプルなバリアント（app/page.tsx から使用）。
 */
export function TimelineView({
  activities,
  activityTypesById,
  projectsById,
  paymentLabelsById: _paymentLabelsById,
  tagsById: _tagsById,
  showProjectHeader = true,
  onSelectActivity,
  onAddSub,
  showHourRules = true,
}: TimelineViewProps): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hourPositions, setHourPositions] = useState<HourPosition[]>([]);

  // ルートアクティビティを特定
  const allIds = new Set<ActivityId>(activities.map((a) => a.id));
  const rootActivities = activities
    .filter((a) => a.parentId === null || !allIds.has(a.parentId))
    .sort((x, y) => x.startedAt.localeCompare(y.startedAt));

  // childrenByParentId マップを構築
  const childrenByParentId = new Map<ActivityId, Activity[]>();
  for (const activity of activities) {
    if (activity.parentId !== null) {
      const arr = childrenByParentId.get(activity.parentId) ?? [];
      arr.push(activity);
      childrenByParentId.set(activity.parentId, arr);
    }
  }
  for (const arr of childrenByParentId.values()) {
    arr.sort((x, y) => x.orderIndex - y.orderIndex);
  }

  const blocks = buildBlocks(rootActivities, activityTypesById);

  // 時間ルールの DOM 位置を計算する
  useLayoutEffect(() => {
    if (!showHourRules || !containerRef.current) return;

    const container = containerRef.current;
    const containerRect = container.getBoundingClientRect();

    const cards = Array.from(
      container.querySelectorAll<HTMLElement>("[data-time-start]"),
    );

    if (cards.length === 0) {
      setHourPositions([]);
      return;
    }

    interface CardInfo {
      startMin: number;
      endMin: number;
      top: number;
      bottom: number;
    }

    const cardInfos: CardInfo[] = cards
      .map((el) => {
        const startMin = parseInt(el.dataset.timeStart ?? "0", 10);
        const endMin = parseInt(el.dataset.timeEnd ?? String(startMin), 10);
        const rect = el.getBoundingClientRect();
        return {
          startMin,
          endMin: endMin > startMin ? endMin : startMin + 1,
          top: rect.top - containerRect.top,
          bottom: rect.bottom - containerRect.top,
        };
      })
      .filter((c) => c.endMin > c.startMin);

    if (cardInfos.length === 0) {
      setHourPositions([]);
      return;
    }

    const minStart = Math.min(...cardInfos.map((c) => c.startMin));
    const maxEnd = Math.max(...cardInfos.map((c) => c.endMin));
    const firstHour = Math.floor(minStart / 60);
    const lastHour = Math.ceil(maxEnd / 60);

    const positions: HourPosition[] = [];
    let prevTop = -Infinity;

    for (let h = firstHour; h <= lastHour; h++) {
      const targetMin = h * 60;

      const containing = cardInfos.find(
        (c) => c.startMin <= targetMin && targetMin <= c.endMin,
      );

      let top: number;

      if (containing) {
        const ratio =
          (targetMin - containing.startMin) / (containing.endMin - containing.startMin);
        top = containing.top + ratio * (containing.bottom - containing.top);
      } else {
        const before = cardInfos
          .filter((c) => c.endMin <= targetMin)
          .sort((a, b) => b.endMin - a.endMin)[0];
        const after = cardInfos
          .filter((c) => c.startMin >= targetMin)
          .sort((a, b) => a.startMin - b.startMin)[0];

        if (before && after) {
          const gapRatio =
            (targetMin - before.endMin) / (after.startMin - before.endMin);
          top = before.bottom + gapRatio * (after.top - before.bottom);
        } else if (before) {
          top = before.bottom + 8;
        } else if (after) {
          top = after.top - 8;
        } else {
          continue;
        }
      }

      if (top - prevTop < MIN_HOUR_GAP_PX) continue;

      positions.push({ hour: h, top: Math.round(top) });
      prevTop = top;
    }

    setHourPositions(positions);
  });

  if (activities.length === 0) {
    return (
      <div className="px-4 py-8 text-center text-text-tertiary text-body-sm">
        アクティビティがありません
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative pr-[18px]"
      style={{ paddingLeft: HOUR_GUTTER }}
    >
      {/* 時間ルールオーバーレイ */}
      {showHourRules && <HourRulesOverlay positions={hourPositions} />}

      {/* カードレイヤー */}
      <div className="relative z-[1]">
        {blocks.map((block, blockIndex) => {
          if (block.kind === "event") {
            return (
              <EventMarker
                key={block.activity.id}
                kind="sleep"
                time={formatTime(block.activity.startedAt)}
              />
            );
          }

          const { projectId, items } = block;
          const project = projectId ? (projectsById.get(projectId) ?? null) : null;

          const blockStartedAt = items[0]?.startedAt ?? "";
          const lastItem = items[items.length - 1];
          const blockEndedAt = lastItem?.endedAt ?? lastItem?.startedAt ?? blockStartedAt;

          const blockPayTotal = items.reduce((sum, a) => {
            const self = a.payments.reduce((s, p) => s + p.amount, 0);
            const children = childrenByParentId.get(a.id) ?? [];
            const childPay = children.reduce(
              (s, c) => s + c.payments.reduce((cs, p) => cs + p.amount, 0),
              0,
            );
            return sum + self + childPay;
          }, 0);

          return (
            <div key={`block-${blockIndex}`}>
              {/* プロジェクトヘッダー（showProjectHeader が true の場合のみ）*/}
              {showProjectHeader && blockStartedAt && (
                <ProjectHeading
                  project={project}
                  startedAt={blockStartedAt}
                  endedAt={blockEndedAt}
                  payTotal={blockPayTotal}
                  onAddSub={onAddSub}
                />
              )}

              <div
                className="flex flex-col gap-1.5"
                style={{ paddingLeft: CARD_LEFT }}
              >
                {items.map((activity, itemIndex) => {
                  const type = activity.typeId
                    ? activityTypesById.get(activity.typeId)
                    : undefined;
                  const primaryProject = activity.projectIds[0]
                    ? (projectsById.get(activity.projectIds[0]) ?? undefined)
                    : undefined;
                  const crossProjects = activity.projectIds
                    .slice(1)
                    .map((pid) => projectsById.get(pid))
                    .filter((p): p is Project => p !== undefined);

                  const children = childrenByParentId.get(activity.id) ?? [];
                  const childPaymentTotal = children.reduce(
                    (s, c) => s + c.payments.reduce((cs, p) => cs + p.amount, 0),
                    0,
                  );

                  const prevActivity = items[itemIndex - 1];
                  const spacerHeight = prevActivity
                    ? gapHeight(
                        isoToMinsAbsolute(prevActivity.endedAt ?? prevActivity.startedAt),
                        isoToMinsAbsolute(activity.startedAt),
                      )
                    : 0;

                  return (
                    <React.Fragment key={activity.id}>
                      {spacerHeight > 0 && (
                        <div className="shrink-0" style={{ height: spacerHeight }} />
                      )}
                      <ActivityCard
                        activity={activity}
                        type={type}
                        primaryProject={primaryProject}
                        crossProjects={crossProjects}
                        showImportance
                        childPaymentTotal={childPaymentTotal}
                        onOpen={() => onSelectActivity(activity)}
                      />

                      {/* 子アクティビティ */}
                      {children.length > 0 && (
                        <div
                          className="flex flex-col gap-1 mt-0.5"
                          style={{ paddingLeft: CHILD_INDENT }}
                        >
                          {children.map((child) => {
                            const childType = child.typeId
                              ? activityTypesById.get(child.typeId)
                              : undefined;
                            const childCrossProjects = child.projectIds
                              .slice(1)
                              .map((pid) => projectsById.get(pid))
                              .filter((p): p is Project => p !== undefined);

                            return (
                              <ActivityCard
                                key={child.id}
                                activity={child}
                                type={childType}
                                crossProjects={childCrossProjects}
                                showImportance
                                onOpen={() => onSelectActivity(child)}
                              />
                            );
                          })}
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
