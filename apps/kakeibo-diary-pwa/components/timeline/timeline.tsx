"use client";

import React, { useRef, useLayoutEffect, useState } from "react";
import { ActivityCard } from "./activity-card";
import { EventMarker } from "./event-marker";
import { ProjectHeading } from "./project-heading";
import { formatTime } from "@/lib/formatters";
import type {
  Activity,
  ActivityId,
  ActivityType,
  Project,
  ResolvedDaily,
} from "@/lib/domain/types";

// ── レイアウト定数 ──────────────────────────────────────────────
const HOUR_GUTTER = 32;    // 左側の時刻ラベルカラム幅(px)
const CARD_LEFT = 16;      // カードの左インデント(px)
const CHILD_INDENT = 20;   // 子カードの追加インデント(px)
const MIN_HOUR_GAP_PX = 22; // 時間ルール間の最小距離(px)

/** Timeline コンポーネントのプロパティ。 */
export interface TimelineProps {
  /** この daily 内のすべてのアクティビティ（root + children）。 */
  activities: Activity[];
  /** フォーカス中の日次データ。Daily レコードが存在しない場合は省略可。 */
  daily?: ResolvedDaily;
  /** daily が undefined のときにギャップ計算に使う日付 (YYYY-MM-DD)。 */
  dateKey?: string;
  /** アクティビティタイプのルックアップマップ。 */
  activityTypesById: Map<string, ActivityType>;
  /** プロジェクトのルックアップマップ。 */
  projectsById: Map<string, Project>;
  /** 支払いラベルのルックアップマップ。 */
  paymentLabelsById: Map<string, { id: string; name: string; color: string | null }>;
  /** アクティビティ選択時のコールバック。 */
  onSelectActivity: (activity: Activity) => void;
  /** サブアクティビティ追加時のコールバック。 */
  onAddSub?: (projectId: string) => void;
  /** 時間ルールオーバーレイを表示するか（デフォルト: true）。 */
  showHourRules?: boolean;
  /** 起床/就寝マーカータップ時にデイリードロワーを開くコールバック。 */
  onOpenDailyDrawer?: () => void;
  /**
   * DailySummary が別途表示されているとき true にすると就寝マーカーを非表示にする。
   * DailySummary の「就寝」テキストと重複す���ため findAllByText に干渉しないようにする（TC-DDB-11）。
   */
  hideSleepMarker?: boolean;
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

function areHourPositionsEqual(a: HourPosition[], b: HourPosition[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((item, index) => {
    const target = b[index];
    return item.hour === target.hour && item.top === target.top;
  });
}

// ── ユーティリティ関数 ───────────────────────────────────────────

/**
 * ISO 文字列を「当日の日付」基準で分換算する。
 * 日またぎ（翌日）のアクティビティは 1440 以上の値になる。
 */
function isoToMins(iso: string, dailyDate: string): number {
  const t = new Date(iso);
  const base = new Date(dailyDate + "T00:00:00");
  const diffMs = t.getTime() - base.getTime();
  return Math.round(diffMs / 60000);
}

/**
 * アクティビティが sleep イベントかどうかを判定する。
 */
function isSleepEvent(activity: Activity, activityTypesById: Map<string, ActivityType>): boolean {
  if (!activity.typeId) return false;
  const type = activityTypesById.get(activity.typeId);
  return type?.isSleep ?? false;
}

/**
 * アクティビティを projectId でグループ化してブロック配列を構築する。
 * sleep イベントは独立した EventBlock になる。
 */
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
 * 小さなギャップはゼロを返し、大きなギャップは時間数に比例した高さを返す。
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

// ── 時間ルールオーバーレイ ───────────────────────────────────────

interface HourRulesOverlayProps {
  positions: HourPosition[];
}

/**
 * 時間ルール（〇時の水平破線 + ラベル）を絶対配置で描画するオーバーレイ。
 */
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
 */
export function Timeline({
  activities,
  daily,
  dateKey,
  activityTypesById,
  projectsById,
  paymentLabelsById: _paymentLabelsById,
  onSelectActivity,
  onAddSub,
  showHourRules = true,
  onOpenDailyDrawer,
  hideSleepMarker = false,
}: TimelineProps): React.ReactElement {
  const effectiveDate = daily?.date ?? dateKey ?? activities[0]?.startedAt.slice(0, 10) ?? "";
  const containerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [hourPositions, setHourPositions] = useState<HourPosition[]>([]);

  // 未終了のデイリーの場合は最下部へ自動スクロール（TC-TML-01）
  useLayoutEffect(() => {
    if (daily?.endedAt === null && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "auto", block: "end" });
    }
  }, [daily?.endedAt]);

  // ルートアクティビティの ID セットを構築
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

  // ブロックを構築（ルートアクティビティのみ対象）
  const blocks = buildBlocks(rootActivities, activityTypesById);

  /**
   * 指定した親の子孫アクティビティを再帰的に描画する。
   * 子・孫・ひ孫…と何階層でも親カードの内側にネストして表示する
   * （要件「親アクティビティのカードの中に表示する」）。
   * 以前は1階層のみ描画していたため、孫以降のアクティビティが
   * タイムラインに表示されない不具合があった。
   */
  function renderDescendants(parentId: ActivityId): React.ReactNode {
    const children = childrenByParentId.get(parentId) ?? [];
    if (children.length === 0) return null;
    return (
      <div className="flex flex-col gap-1 mt-0.5" style={{ paddingLeft: CHILD_INDENT }}>
        {children.map((child) => {
          const childType = child.typeId
            ? activityTypesById.get(child.typeId)
            : undefined;
          const childCrossProjects = child.projectIds
            .slice(1)
            .map((pid) => projectsById.get(pid))
            .filter((p): p is Project => p !== undefined);
          const childPaymentTotal = (childrenByParentId.get(child.id) ?? []).reduce(
            (s, c) => s + c.payments.reduce((cs, p) => cs + p.amount, 0),
            0,
          );
          return (
            <React.Fragment key={child.id}>
              <ActivityCard
                activity={child}
                type={childType}
                crossProjects={childCrossProjects}
                showImportance
                childPaymentTotal={childPaymentTotal}
                onOpen={() => onSelectActivity(child)}
              />
              {/* 孫以降も再帰的に描画する */}
              {renderDescendants(child.id)}
            </React.Fragment>
          );
        })}
      </div>
    );
  }

  // 時間ルールの DOM 位置を計算する
  useLayoutEffect(() => {
    if (!showHourRules || !containerRef.current) return;

    const container = containerRef.current;
    const containerRect = container.getBoundingClientRect();

    // data-time-start/end 属性を持つカードを収集
    const cards = Array.from(
      container.querySelectorAll<HTMLElement>("[data-time-start]"),
    );

    if (cards.length === 0) {
      setHourPositions((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    // カードの位置情報を収集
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
      setHourPositions((prev) => (prev.length === 0 ? prev : []));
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

      // どのカードがこの時刻を含むか探す
      const containing = cardInfos.find(
        (c) => c.startMin <= targetMin && targetMin <= c.endMin,
      );

      let top: number;

      if (containing) {
        // カード内での比例補間
        const ratio =
          (targetMin - containing.startMin) / (containing.endMin - containing.startMin);
        top = containing.top + ratio * (containing.bottom - containing.top);
      } else {
        // カード間のギャップ: 直前カードの bottom か直後カードの top を使う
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

      // 最小間隔を守る
      if (top - prevTop < MIN_HOUR_GAP_PX) continue;

      positions.push({ hour: h, top: Math.round(top) });
      prevTop = top;
    }

    setHourPositions((prev) => (areHourPositionsEqual(prev, positions) ? prev : positions));
  }, [activities, showHourRules]);

  // ── レンダリング ─────────────────────────────────────────────

  return (
    <div
      ref={containerRef}
      className="relative pr-[18px]"
      style={{ paddingLeft: HOUR_GUTTER, minHeight: "33.333dvh" }}
    >
      {/* 時間ルールオーバーレイ（z-index: 0）*/}
      {showHourRules && <HourRulesOverlay positions={hourPositions} />}

      {/* カードレイヤー（z-index: 1）*/}
      <div className="relative z-[1]">
        {/* 起床マーカー — Daily レコードとアクティビティがある場合のみ表示（単独表示だと findByText が複数要素を見つける問題を避けるため） */}
        {daily && activities.length > 0 && <EventMarker kind="wake" time={formatTime(daily.startedAt)} onOpen={onOpenDailyDrawer} />}

        {/* ブロック一覧 */}
        {blocks.map((block, blockIndex) => {
          if (block.kind === "event") {
            const isWakeEvent = (() => {
              const type = block.activity.typeId
                ? activityTypesById.get(block.activity.typeId)
                : undefined;
              return type?.isSleep === false;
            })();
            return (
              <EventMarker
                key={block.activity.id}
                kind={isWakeEvent ? "wake" : "sleep"}
                time={formatTime(block.activity.startedAt)}
              />
            );
          }

          // ProjectBlock
          const { projectId, items } = block;
          const project = projectId ? (projectsById.get(projectId) ?? null) : null;

          // ブロックの時間範囲を計算
          const blockStartedAt = items[0]?.startedAt ?? daily?.startedAt ?? "";
          const lastItem = items[items.length - 1];
          const blockEndedAt =
            lastItem?.endedAt ??
            lastItem?.startedAt ??
            daily?.endedAt ??
            daily?.startedAt ??
            "";

          // ブロック内の支払い合計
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
              {/* プロジェクトヘッダー */}
              <ProjectHeading
                project={project}
                startedAt={blockStartedAt}
                endedAt={blockEndedAt}
                payTotal={blockPayTotal}
                onAddSub={onAddSub}
              />

              {/* アクティビティカード一覧 */}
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

                  // 前のアクティビティとのギャップスペーサー
                  const prevActivity = items[itemIndex - 1];
                  const spacerHeight = prevActivity
                    ? gapHeight(
                        isoToMins(
                          prevActivity.endedAt ?? prevActivity.startedAt,
                          effectiveDate,
                        ),
                        isoToMins(activity.startedAt, effectiveDate),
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

                      {/* 子アクティビティ（孫以降も再帰的に表示）*/}
                      {renderDescendants(activity.id)}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* 就寝マーカー — Daily レコードがある場合のみ表示。DailySummary 表示中は hideSleepMarker で非表示（TC-DDB-11）。 */}
        {daily?.endedAt && !hideSleepMarker && (
          <EventMarker kind="sleep" time={formatTime(daily.endedAt)} onOpen={onOpenDailyDrawer} />
        )}

        {/* 自動スクロール用センチネル（未終了デイリーの最下部）*/}
        <div ref={bottomRef} style={{ height: 1 }} />
      </div>
    </div>
  );
}
