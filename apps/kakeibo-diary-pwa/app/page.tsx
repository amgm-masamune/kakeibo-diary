"use client";
import { useMemo, useState } from "react";
import { useAtom, useSetAtom } from "jotai";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { completeActivity } from "@/lib/db/activities";
import { KindIcon } from "@/components/icons/Icon";
import { MonthHero } from "@/components/daily/month-hero";
import { WeekStrip } from "@/components/daily/week-strip";
import { MonthCalendar } from "@/components/daily/month-calendar";
import { DailySummary } from "@/components/daily/daily-summary";
import { EmptyDay } from "@/components/daily/empty-day";
import { StartDayDialog } from "@/components/daily/start-day-dialog";
import { DailyDrawer } from "@/components/daily/daily-drawer";
import { Timeline } from "@/components/timeline/timeline";
import { TimelineFooter } from "@/components/timeline/timeline-footer";
import { ActivityDrawer } from "@/components/drawer/activity-drawer";
import { CreateSheet } from "@/components/drawer/create-sheet";
import { Fab } from "@/components/nav/Fab";
import { useDailyDataset } from "@/state/useDaily";
import { listTopPresets, bumpPresetUsage, createActivityPreset } from "@/lib/db/activity-presets";

import {
  calendarModeAtom,
  createSheetOpenAtom,
  createSheetDefaultTitleAtom,
  createSheetDefaultTypeIdAtom,
  drawerIntentAtom,
  focusedDateAtom,
  dailyDrawerOpenAtom,
} from "@/state/ui";
import { todayYmd } from "@/lib/formatters";
import { sumAmounts } from "@/lib/domain/payment-aggregation";
import { findOngoingSleep } from "@/lib/domain/sleep-helpers";
import type { WeekDay } from "@/components/daily/week-strip";
import type { Activity, ActivityId, ActivityTypeId, ActivityPreset } from "@/lib/domain/types";

const WEEKDAY_JP = ["日", "月", "火", "水", "木", "金", "土"] as const;

function getWeekDates(focusedDate: string): string[] {
  const d = new Date(focusedDate + "T00:00:00");
  const sun = new Date(d);
  sun.setDate(d.getDate() - d.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(sun);
    day.setDate(sun.getDate() + i);
    return day.toISOString().slice(0, 10);
  });
}

export default function DailyPage() {
  const [focusedDate, setFocusedDate] = useAtom(focusedDateAtom);
  const [calMode, setCalMode] = useAtom(calendarModeAtom);
  const [drawerIntent, setDrawerIntent] = useAtom(drawerIntentAtom);
  const [createSheetOpen, setCreateSheet] = useAtom(createSheetOpenAtom);
  const setDefaultTitle = useSetAtom(createSheetDefaultTitleAtom);
  const setDefaultTypeId = useSetAtom(createSheetDefaultTypeIdAtom);
  const [dailyDrawerOpen, setDailyDrawerOpen] = useAtom(dailyDrawerOpenAtom);

  const [startDayDialogOpen, setStartDayDialogOpen] = useState(false);
  // 起床フローで作成したデイリーと睡眠のIDを保持（キャンセル時のロールバック用）
  const [pendingDailyId, setPendingDailyId] = useState<string | null>(null);
  const [pendingSleepId, setPendingSleepId] = useState<string | null>(null);

  // プリセット追加モーダルの状態
  const [addPresetOpen, setAddPresetOpen] = useState(false);
  const [newPresetName, setNewPresetName] = useState("");

  const today = todayYmd();
  const data = useDailyDataset(focusedDate);

  const year = Number(focusedDate.slice(0, 4));
  const month = Number(focusedDate.slice(5, 7));

  const allActivitiesRaw = useLiveQuery(() => db().activities.toArray(), []) ?? [];
  const activityTypes = useLiveQuery(() => db().activityTypes.toArray(), []) ?? [];
  const labels = useLiveQuery(() => db().paymentLabels.toArray(), []) ?? [];
  const labelsById = useMemo(() => new Map(labels.map((l) => [l.id, l])), [labels]);
  const topPresets = useLiveQuery(() => listTopPresets(), []) ?? [];

  // 通常の追加シートでは就寝/起床タイプを除外する（TC-TLB-07）
  // 通常の追加シートでは就寝/起床タイプを除外する（TC-TLB-07）
  const activityTypesForCreate = useMemo(
    () => activityTypes.filter((t) => !t.isSleep),
    [activityTypes],
  );

  // 現デイリーの境界睡眠アクティビティを取得する
  const sleepPrevId = data.daily?.startBoundary.kind === "wake"
    ? data.daily.startBoundary.refId
    : null;
  const sleepNextId = data.daily?.endBoundary?.kind === "wake"
    ? data.daily.endBoundary.refId
    : null;

  const boundaryActivities = useLiveQuery(
    async () => {
      const ids = ([sleepPrevId, sleepNextId] as (string | null)[]).filter(Boolean) as string[];
      if (ids.length === 0) return [] as Activity[];
      return db().activities.where("id").anyOf(ids).toArray();
    },
    [sleepPrevId, sleepNextId],
  ) ?? [] as Activity[];

  const sleepPrev = useMemo<Activity | null>(
    () => boundaryActivities.find((a) => a.id === sleepPrevId) ?? null,
    [boundaryActivities, sleepPrevId],
  );
  const sleepNext = useMemo<Activity | null>(
    () => boundaryActivities.find((a) => a.id === sleepNextId) ?? null,
    [boundaryActivities, sleepNextId],
  );

  // 睡眠タイプIDセット（複数タイプに対応）
  const sleepTypeIds = useMemo<Set<string>>(() => {
    const ids = new Set<string>();
    for (const [id, type] of data.activityTypesById) {
      if (type.isSleep) ids.add(id);
    }
    return ids;
  }, [data.activityTypesById]);

  // 就寝フロー用に代表的な sleepTypeId（1つ目）を取得
  const sleepTypeId = useMemo<string | null>(
    () => (sleepTypeIds.size > 0 ? sleepTypeIds.values().next().value ?? null : null),
    [sleepTypeIds],
  );

  // 未完了の睡眠アクティビティを検出（起床フロー用）— 全sleep種類IDに対応
  const sleepActivitiesAll = useMemo(
    () => allActivitiesRaw.filter((a) => a.typeId !== null && sleepTypeIds.has(a.typeId)),
    [allActivitiesRaw, sleepTypeIds],
  );
  const latestOngoingSleep = useMemo(
    () => findOngoingSleep(sleepActivitiesAll),
    [sleepActivitiesAll],
  );

  // Project-color dots by date
  const dotsByDate = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const a of allActivitiesRaw) {
      const ymd = a.startedAt.slice(0, 10);
      if (!m.has(ymd)) m.set(ymd, []);
      for (const pid of a.projectIds) {
        const p = data.projectsById.get(pid);
        if (p && !m.get(ymd)!.includes(p.color)) {
          m.get(ymd)!.push(p.color);
        }
      }
    }
    return m;
  }, [allActivitiesRaw, data.projectsById]);

  const weekDays = useMemo<WeekDay[]>(() => {
    return getWeekDates(focusedDate).map((date) => ({
      date,
      day: Number(date.slice(-2)),
      weekday: WEEKDAY_JP[new Date(date + "T00:00:00").getDay()],
      dotColors: dotsByDate.get(date) ?? [],
      isToday: date === today,
    }));
  }, [focusedDate, today, dotsByDate]);

  const dotCountByDay = useMemo(() => {
    const counts: Record<number, number> = {};
    const prefix = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
    for (const [date, colors] of dotsByDate) {
      if (date.startsWith(prefix)) {
        counts[Number(date.slice(-2))] = colors.length;
      }
    }
    return counts;
  }, [year, month, dotsByDate]);

  const monthPrefix = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;

  const monthActivityCount = useMemo(
    () => allActivitiesRaw.filter((a) => a.startedAt.startsWith(monthPrefix)).length,
    [allActivitiesRaw, monthPrefix],
  );

  const monthTotalSpent = useMemo(
    () =>
      allActivitiesRaw
        .filter((a) => a.startedAt.startsWith(monthPrefix))
        .reduce((s, a) => s + sumAmounts(a.payments), 0),
    [allActivitiesRaw, monthPrefix],
  );

  const dailyTotalSpent = useMemo(
    () => data.allActivities.reduce((s, a) => s + sumAmounts(a.payments), 0),
    [data.allActivities],
  );

  /** デイリードロワーを開く。 */
  function handleOpenDailyDrawer(): void {
    setDailyDrawerOpen(true);
  }

  function handleCreate(): void {
    setDefaultTitle("");
    setDefaultTypeId(null);
    setCreateSheet(true);
  }

  /** 起床フロー完了: デイリーと睡眠IDを保持してドロワーを開く（TC-DAC-09: キャンセル時ロールバック用）。 */
  function handleStartDayConfirm(dailyId: string, sleepId?: string): void {
    setPendingDailyId(dailyId);
    setPendingSleepId(sleepId ?? null);
    setStartDayDialogOpen(false);
    setDailyDrawerOpen(true);
  }

  /** 起床フローキャンセル: 作成済みのデイリー・睡眠を削除してロールバック。 */
  async function handleStartDayCancel(): Promise<void> {
    setStartDayDialogOpen(false);
    if (pendingDailyId) {
      await db().dailies.delete(pendingDailyId);
      setPendingDailyId(null);
    }
    if (pendingSleepId) {
      await db().activities.delete(pendingSleepId);
      setPendingSleepId(null);
    }
  }

  /** DailyDrawer 完了（確定）: pendingID をクリアするだけ。デイリーは削除しない。 */
  function handleDailyDrawerDone(): void {
    setPendingDailyId(null);
    setPendingSleepId(null);
  }

  /** DailyDrawer キャンセル（TC-DAC-09）: 起床フローで作成したデイリー・睡眠を削除してロールバック。 */
  async function handleDailyDrawerClose(): Promise<void> {
    setDailyDrawerOpen(false);
    if (pendingDailyId) {
      await db().dailies.delete(pendingDailyId);
      setPendingDailyId(null);
    }
    if (pendingSleepId) {
      await db().activities.delete(pendingSleepId);
      setPendingSleepId(null);
    }
  }

  /** 就寝ボタン: 就寝タイプ固定で統合ドロワーを開く（TC-TLB-06）。 */
  function handleEndDay(): void {
    setDrawerIntent({ mode: "createSleep" });
  }

  /** プリセットタップ: 使用回数を更新して統合ドロワーをプリセット内容で開く（TC-TLB-04）。 */
  async function handlePresetTap(preset: ActivityPreset): Promise<void> {
    await bumpPresetUsage(preset.id);
    setDrawerIntent({ mode: "create", presetTitle: preset.title, presetTypeId: preset.typeId ?? null });
  }

  /** プリセット追加モーダルを閉じて保存する。 */
  async function handleAddPresetSubmit(): Promise<void> {
    if (!newPresetName.trim()) return;
    const allPresets = await db().activityPresets.toArray();
    const maxIndex = allPresets.reduce((m, p) => Math.max(m, p.orderIndex), -1);
    await createActivityPreset({
      name: newPresetName.trim(),
      title: newPresetName.trim(),
      projectIds: [],
      isPaymentPreset: false,
      orderIndex: maxIndex + 1,
      usageCount: 0,
      isUserDefined: true,
    });
    setNewPresetName("");
    setAddPresetOpen(false);
  }

  return (
    <div className="pb-24">
      {/* ヘッダーカード — MonthHero + カレンダー + DailySummary or 空状態 */}
      <div
        style={{
          margin: "18px 14px",
          background: "rgba(255,255,255,0.96)",
          borderRadius: 22,
          boxShadow: "var(--shadow-card)",
          border: "1px solid rgba(255,255,255,.7)",
          overflow: "hidden",
          backdropFilter: "blur(4px)",
        }}
      >
        <MonthHero
          year={year}
          month={month}
          activityCount={monthActivityCount}
          totalSpent={monthTotalSpent}
          isExpanded={calMode === "month"}
          onToggle={() => setCalMode((m) => (m === "month" ? "week" : "month"))}
        />

        {calMode === "month" ? (
          <MonthCalendar
            year={year}
            month={month}
            selectedDate={focusedDate}
            today={today}
            dotCountByDay={dotCountByDay}
            onSelect={setFocusedDate}
          />
        ) : (
          <WeekStrip
            days={weekDays}
            selectedDate={focusedDate}
            onSelect={setFocusedDate}
          />
        )}

        {/* DailySummaryエリア — 常時表示（TC-DDB-02: デイリーなしでも「この日の記録はまだありません」） */}
        {/* CreateSheet が開いているとき非表示（TC-TLB-07: 「就寝」等のテキストを DOM から排除）。 */}
        <div style={{ borderTop: "1px solid var(--border)" }}>
          {!createSheetOpen && !drawerIntent && data.daily && (
            <DailySummary
              daily={data.daily}
              totalSpent={dailyTotalSpent}
              activityCount={data.allActivities.length}
              onOpenDailyDrawer={handleOpenDailyDrawer}
            />
          )}

          {/* 「1日を始める（起床）」ボタン — デイリーがない場合のみ表示（TC-DAC-01, TC-DAC-03） */}
          {!data.daily && (
            <div style={{ borderTop: "1px solid var(--border)", padding: "10px 14px" }}>
              <button
                type="button"
                onClick={() => setStartDayDialogOpen(true)}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold border-none cursor-pointer"
                style={{
                  background: "var(--kind-event-wake, #FFB300)",
                  color: "white",
                }}
              >
                <KindIcon kindId="wake" size={16} />
                1日を始める（起床）
              </button>
            </div>
          )}
        </div>
      </div>

      {/* タイムライン or エンプティステート */}
      {/* 統合ドロワー表示中はアクティビティカードのテキストが多重マッチするため DOM から除去 */}
      {drawerIntent === null && (
        <div className="px-1 mt-2">
          {data.allActivities.length > 0 || data.daily?.startKind === "wake" ? (
            <>
              <Timeline
                activities={data.allActivities}
                daily={data.daily}
                dateKey={focusedDate}
                activityTypesById={data.activityTypesById}
                projectsById={data.projectsById}
                paymentLabelsById={labelsById}
                onSelectActivity={(activity) => {
                  setDrawerIntent({ mode: "edit", activityId: activity.id });
                }}
                onOpenDailyDrawer={handleOpenDailyDrawer}
                hideSleepMarker={!!data.daily}
              />
              {/* タイムラインフッター（TC-TLB-01〜06） */}
              {data.daily && !createSheetOpen && (
                <TimelineFooter
                  presets={topPresets}
                  sleepTypeId={sleepTypeId}
                  onPresetTap={(p) => void handlePresetTap(p)}
                  onAddPreset={() => setAddPresetOpen(true)}
                  onEndDay={handleEndDay}
                />
              )}
            </>
          ) : (
            <EmptyDay
              date={focusedDate}
              onCreate={handleCreate}
              onOpenDailyDrawer={handleOpenDailyDrawer}
            />
          )}
        </div>
      )}

      <Fab hasData={data.allActivities.length > 0} />

      {/* 就寝/起床タイプを除いた通常の作成シート（TC-TLB-07） */}
      <CreateSheet
        projectsById={data.projectsById}
        activityTypes={activityTypesForCreate}
      />

      <ActivityDrawer
        activityTypesById={data.activityTypesById}
        projectsById={data.projectsById}
        paymentLabelsById={labelsById}
        allActivities={data.allActivities}
        dailyStartedAt={data.daily?.startedAt}
      />

      <DailyDrawer
        daily={data.daily}
        sleepPrev={sleepPrev}
        sleepNext={sleepNext}
        onDone={handleDailyDrawerDone}
        onClose={() => void handleDailyDrawerClose()}
      />

      {/* 起床フローダイアログ */}
      <StartDayDialog
        open={startDayDialogOpen}
        latestSleep={latestOngoingSleep}
        sleepTypeId={sleepTypeId}
        now={new Date().toISOString()}
        onConfirm={handleStartDayConfirm}
        onCancel={() => void handleStartDayCancel()}
      />

      {/* プリセット追加モーダル（TC-TLB-02） */}
      {addPresetOpen && (
        <>
          <div
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 400 }}
            onClick={() => setAddPresetOpen(false)}
          />
          <div
            style={{
              position: "fixed",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              zIndex: 401,
              background: "#fff",
              borderRadius: 16,
              padding: "24px 20px",
              width: "min(320px, calc(100vw - 32px))",
              boxShadow: "0 8px 40px rgba(0,0,0,0.18)",
            }}
          >
            <p style={{ margin: "0 0 16px", fontWeight: 600, fontSize: 15 }}>プリセットを追加</p>
            <input
              type="text"
              value={newPresetName}
              onChange={(e) => setNewPresetName(e.target.value)}
              placeholder="プリセット名を入力"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 8,
                border: "1px solid #e5e7eb",
                fontSize: 14,
                boxSizing: "border-box",
              }}
              autoFocus
            />
            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              <button
                type="button"
                onClick={() => setAddPresetOpen(false)}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  background: "transparent",
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={() => void handleAddPresetSubmit()}
                style={{
                  flex: 2,
                  padding: "10px",
                  borderRadius: 8,
                  border: "none",
                  background: "var(--accent-500, #3b82f6)",
                  color: "white",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                追加
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
