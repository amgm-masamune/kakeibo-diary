"use client";
import { useMemo, useState } from "react";
import { useAtom, useSetAtom } from "jotai";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { completeActivity, newDrawerSession, rollbackSession } from "@/lib/db/activities";
import { startDayByWakeUp, startDayByFixedTime } from "@/lib/db/dailies";
import { readBoundaryMode, readFixedBoundaryTime, buildFixedBoundaryAt } from "@/lib/settings";
import { MonthHero } from "@/components/daily/month-hero";
import { WeekStrip } from "@/components/daily/week-strip";
import { MonthCalendar } from "@/components/daily/month-calendar";
import { DailySummary } from "@/components/daily/daily-summary";
import { EmptyDay } from "@/components/daily/empty-day";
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
  weekStartDayAtom,
  createSheetOpenAtom,
  createSheetDefaultTitleAtom,
  createSheetDefaultTypeIdAtom,
  drawerIntentAtom,
  focusedDateAtom,
  dailyDrawerOpenAtom,
} from "@/state/ui";
import { todayYmd, localYmd } from "@/lib/formatters";
import {
  getWeekDates,
  addDaysYmd,
  addMonthsYmd,
  resolveTodayTarget,
} from "@/lib/domain/calendar";
import { IconChevDown } from "@/components/icons/Icon";
import { sumAmounts } from "@/lib/domain/payment-aggregation";
import { findOngoingSleep } from "@/lib/domain/sleep-helpers";
import type { WeekDay } from "@/components/daily/week-strip";
import type { Activity, ActivityId, ActivityTypeId, ActivityPreset } from "@/lib/domain/types";

const WEEKDAY_JP = ["日", "月", "火", "水", "木", "金", "土"] as const;

export default function DailyPage() {
  const [focusedDate, setFocusedDate] = useAtom(focusedDateAtom);
  const [calMode, setCalMode] = useAtom(calendarModeAtom);
  const [weekStart] = useAtom(weekStartDayAtom);
  const [drawerIntent, setDrawerIntent] = useAtom(drawerIntentAtom);
  const [createSheetOpen, setCreateSheet] = useAtom(createSheetOpenAtom);
  const setDefaultTitle = useSetAtom(createSheetDefaultTitleAtom);
  const setDefaultTypeId = useSetAtom(createSheetDefaultTypeIdAtom);
  const [dailyDrawerOpen, setDailyDrawerOpen] = useAtom(dailyDrawerOpenAtom);

  // 起床フローのセッション（DrawerSession でロールバック）
  const [wakeUpSession, setWakeUpSession] = useState<ReturnType<typeof newDrawerSession> | null>(null);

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

  // 新モデル(Separator参照)では境界から睡眠を直接引けないため null を返す
  // R1 以降で境界時刻に一致する睡眠の逆引きを実装予定
  const sleepPrev: Activity | null = null;
  const sleepNext: Activity | null = null;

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
      const ymd = localYmd(a.startedAt);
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
    return getWeekDates(focusedDate, weekStart).map((date) => ({
      date,
      day: Number(date.slice(-2)),
      weekday: WEEKDAY_JP[new Date(date + "T00:00:00").getDay()],
      dotColors: dotsByDate.get(date) ?? [],
      isToday: date === today,
    }));
  }, [focusedDate, weekStart, today, dotsByDate]);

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
    () => allActivitiesRaw.filter((a) => localYmd(a.startedAt).startsWith(monthPrefix)).length,
    [allActivitiesRaw, monthPrefix],
  );

  const monthTotalSpent = useMemo(
    () =>
      allActivitiesRaw
        .filter((a) => localYmd(a.startedAt).startsWith(monthPrefix))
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

  /** 前の週／月へ移動する（週モードは7日前、月モードは1ヶ月前）。 */
  function handlePrev(): void {
    setFocusedDate((d) => (calMode === "month" ? addMonthsYmd(d, -1) : addDaysYmd(d, -7)));
  }

  /** 次の週／月へ移動する（週モードは7日後、月モードは1ヶ月後）。 */
  function handleNext(): void {
    setFocusedDate((d) => (calMode === "month" ? addMonthsYmd(d, 1) : addDaysYmd(d, 7)));
  }

  /**
   * 「今日」へ移動する。
   * 進行中デイリーがあればその日、なければ最後の完了デイリーの翌日、
   * どちらも無ければ暦上の今日へフォーカスを移す。
   */
  function handleToday(): void {
    setFocusedDate(resolveTodayTarget(data.allDailies, today));
  }

  function handleCreate(): void {
    setDefaultTitle("");
    setDefaultTypeId(null);
    setCreateSheet(true);
  }

  /**
   * 「1日を始める（起床）」をタップ。
   * カレンダー日付（focusedDate vs today）で branch を決定し、
   * ダイアログなしで直接デイリーを作成する（TC-DAC-02, 05, 06, 07）。
   * - 同日（focusedDate === today）: 未完了睡眠を完了するだけ
   * - 翌日（focusedDate > today or focusedDate !== today）: 前デイリー完了 + 今日を作成
   */
  /**
   * 「1日を始める（起床）」をタップ。
   * EmptyDay（その日にデイリーが存在しない）からの起動なので常に nextDay 扱い。
   *
   * 境界モードに応じて分岐:
   * - ①固定時刻（"fixed"）: 設定の固定時刻でデイリーを作成（睡眠連動なし・TC-DBM-02）
   * - ②睡眠起床（"wake"）: 未完了睡眠完了 or 暫定睡眠作成 + 前デイリー完了 + 今日作成
   */
  async function handleStartDay(): Promise<void> {
    const now = new Date().toISOString();
    const session = newDrawerSession();
    const boundaryMode = readBoundaryMode();

    let dailyId: string | null;

    if (boundaryMode === "fixed") {
      // ①固定時刻モード: 固定時刻でデイリー作成（睡眠連動なし）
      const fixedTime = readFixedBoundaryTime();
      const date = focusedDate;
      const at = buildFixedBoundaryAt(date, fixedTime);
      dailyId = await startDayByFixedTime({ at }, session);
    } else {
      // ②睡眠起床モード（既定）
      dailyId = await startDayByWakeUp(
        {
          branch: "nextDay",
          sleepId: latestOngoingSleep?.id,
          at: now,
          // 明示操作なので「見ているカレンダー日付」にデイリーを作る（21時ルール非適用・バグ①）
          displayDate: focusedDate,
        },
        session,
      );
    }

    if (dailyId) {
      setWakeUpSession(session);
      setDailyDrawerOpen(true);
    }
  }

  /** DailyDrawer 完了（確定）: セッションをクリアするだけ（デイリーは削除しない）。 */
  function handleDailyDrawerDone(): void {
    setWakeUpSession(null);
  }

  /** DailyDrawer キャンセル（TC-DAC-09）: セッションをロールバックして全変更を元に戻す。 */
  async function handleDailyDrawerClose(): Promise<void> {
    setDailyDrawerOpen(false);
    if (wakeUpSession) {
      await rollbackSession(wakeUpSession);
      setWakeUpSession(null);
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
          mode={calMode}
          onPrev={handlePrev}
          onNext={handleNext}
          onToday={handleToday}
        />

        {calMode === "month" ? (
          <MonthCalendar
            year={year}
            month={month}
            selectedDate={focusedDate}
            today={today}
            dotCountByDay={dotCountByDay}
            weekStart={weekStart}
            onSelect={setFocusedDate}
          />
        ) : (
          <WeekStrip
            days={weekDays}
            selectedDate={focusedDate}
            onSelect={setFocusedDate}
          />
        )}

        {/* 週⇔月の表示切り替えトグル（カレンダー中央下部・ダッシュボード上） */}
        <div className="flex justify-center pb-1.5">
          <button
            type="button"
            onClick={() => setCalMode((m) => (m === "month" ? "week" : "month"))}
            aria-label={calMode === "month" ? "月カレンダーを閉じる" : "月カレンダーを開く"}
            aria-expanded={calMode === "month"}
            className="w-9 h-6 rounded-pill border border-border bg-surface text-text-secondary inline-flex items-center justify-center"
          >
            <span
              className="inline-flex transition-transform duration-[var(--duration-base)] ease-[var(--ease-out)]"
              style={{ transform: calMode === "month" ? "rotate(180deg)" : "none" }}
            >
              <IconChevDown size={14} />
            </span>
          </button>
        </div>

        {/* ダッシュボードエリア — デイリーあり: DailySummary / なし: EmptyDay（TC-DDB-01, TC-DDB-02） */}
        {/* CreateSheet・ドロワーが開いているとき非表示（TC-TLB-07）。 */}
        {/* isLoaded が false の間（DB ロード中）は非表示（起床テキストの早期出現を防ぐ）。 */}
        <div style={{ borderTop: "1px solid var(--border)" }}>
          {!createSheetOpen && !drawerIntent && data.isLoaded && (
            data.daily ? (
              <DailySummary
                daily={data.daily}
                totalSpent={dailyTotalSpent}
                activityCount={data.allActivities.length}
                onOpenDailyDrawer={handleOpenDailyDrawer}
              />
            ) : (
              <EmptyDay
                date={focusedDate}
                onStartDay={() => void handleStartDay()}
              />
            )
          )}
        </div>
      </div>

      {/* タイムライン — デイリーまたはアクティビティが存在する場合のみ表示 */}
      {/* 統合ドロワー表示中はアクティビティカードのテキストが多重マッチするため DOM から除去 */}
      {drawerIntent === null && (data.daily || data.allActivities.length > 0) && (
        <div className="px-1 mt-2">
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
        allDailies={data.allDailies}
        sleepActivities={sleepActivitiesAll}
        onDone={handleDailyDrawerDone}
        onClose={() => void handleDailyDrawerClose()}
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
