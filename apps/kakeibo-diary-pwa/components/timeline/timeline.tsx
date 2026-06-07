"use client";

import React, { useRef, useLayoutEffect } from "react";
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
const CARD_LEFT = 16;      // カードの左インデント(px)
const CHILD_INDENT = 20;   // 子カードの追加インデント(px)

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
  /**
   * 時間ルールオーバーレイの表示フラグ（後方互換のため受け取るが、現在は無視される）。
   * 要件「タイムライン左側の時刻ラベル廃止」（バグ②）により時刻ラベル・カラム・破線は描画しない。
   * @deprecated 時刻ルールは廃止。プロパティは story 互換のため残置。
   */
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
  onOpenDailyDrawer,
  hideSleepMarker = false,
}: TimelineProps): React.ReactElement {
  const effectiveDate = daily?.date ?? dateKey ?? activities[0]?.startedAt.slice(0, 10) ?? "";
  const bottomRef = useRef<HTMLDivElement>(null);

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
   * 子・孫・ひ孫…と何階層でも親カードの**内側**にネストして表示する
   * （要件「サブアクティビティは親アクティビティのカードの中に表示する」新規③）。
   * 各子カードは自身の子孫を children として内包する。
   */
  function renderDescendants(parentId: ActivityId): React.ReactNode {
    const children = childrenByParentId.get(parentId) ?? [];
    if (children.length === 0) return null;
    return (
      <div
        className="flex flex-col gap-1 mt-2 rounded-lg border-l-2 border-border bg-surface-sunken/60 py-1.5 pr-1.5"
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
          const childPaymentTotal = (childrenByParentId.get(child.id) ?? []).reduce(
            (s, c) => s + c.payments.reduce((cs, p) => cs + p.amount, 0),
            0,
          );
          return (
            <ActivityCard
              key={child.id}
              activity={child}
              type={childType}
              crossProjects={childCrossProjects}
              showImportance
              childPaymentTotal={childPaymentTotal}
              onOpen={() => onSelectActivity(child)}
            >
              {/* 孫以降も再帰的に内包する */}
              {renderDescendants(child.id)}
            </ActivityCard>
          );
        })}
      </div>
    );
  }

  // ── レンダリング ─────────────────────────────────────────────

  return (
    <div
      className="relative pr-[18px] pl-1"
      style={{ minHeight: "33.333dvh" }}
    >
      {/* カードレイヤー */}
      <div className="relative z-[1]">
        {/* 起床マーカー — Daily レコードとアクティビティがある場合のみ表示（単独表示だと findByText が複数要素を見つける問題を避けるため） */}
        {daily && activities.length > 0 && <EventMarker kind="wake" time={formatTime(daily.startedAt)} onOpen={onOpenDailyDrawer} />}

        {/* ブロック一覧 */}
        {blocks.map((block, blockIndex) => {
          if (block.kind === "event") {
            const sleepActivity = block.activity;
            const sleepType = sleepActivity.typeId
              ? activityTypesById.get(sleepActivity.typeId)
              : undefined;
            const isWakeEvent = sleepType?.isSleep === false;
            return (
              <React.Fragment key={sleepActivity.id}>
                {/* 境界マーカー（起床/就寝） */}
                <EventMarker
                  kind={isWakeEvent ? "wake" : "sleep"}
                  time={formatTime(sleepActivity.startedAt)}
                />
                {/* 睡眠アクティビティ自体もカードとして表示（タップで編集可能・要望対応） */}
                <div className="flex flex-col gap-1.5" style={{ paddingLeft: CARD_LEFT }}>
                  <ActivityCard
                    activity={sleepActivity}
                    type={sleepType}
                    crossProjects={[]}
                    showImportance
                    onOpen={() => onSelectActivity(sleepActivity)}
                  />
                </div>
              </React.Fragment>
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
                      >
                        {/* 子アクティビティ（孫以降も再帰的に）をカードの内側に表示（新規③）*/}
                        {renderDescendants(activity.id)}
                      </ActivityCard>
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
