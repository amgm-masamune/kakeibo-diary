"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useAtom, useAtomValue } from "jotai";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { KindIcon } from "@/components/icons/Icon";
import { inferKind } from "@/lib/domain/kind";
import {
  toDatetimeLocalInput,
  fromDatetimeLocalInput,
  todayYmd,
  splitDateTime,
  joinDateTime,
} from "@/lib/formatters";
import {
  newDrawerSession,
  createActivityTracked,
  rollbackSession,
  deleteActivity,
  saveActivityDraft,
  completeActivity,
  listChildren,
} from "@/lib/db/activities";
import {
  computeChildStartedAt,
  computeCreateDefaultStartedAt,
} from "@/lib/domain/activity-placement";
import { makeEmptyDraft } from "@/lib/domain/tag-presets";
import { newActivityId } from "@/lib/domain/ids";
import { db } from "@/lib/db";
import { drawerIntentAtom, focusedDateAtom } from "@/state/ui";
import type {
  Activity,
  ActivityId,
  ActivityType,
  ActivityTypeId,
  PaymentLabelId,
  PaymentMethodId,
  Project,
  ProjectId,
} from "@/lib/domain/types";

interface PaymentRow {
  key: string;
  amount: string;
  paidAt: string;
  methodId: string;
  labelId: string;
  note: string;
}

/**
 * 新しい支払い行を生成する。
 * @param defaultLocal 既定の支払い時刻（datetime-local 形式 "YYYY-MM-DDTHH:mm"、または日付のみ "YYYY-MM-DD"）
 */
function newPaymentRow(defaultLocal: string): PaymentRow {
  return {
    key: Math.random().toString(36).slice(2),
    amount: "",
    paidAt: defaultLocal,
    methodId: "",
    labelId: "",
    note: "",
  };
}

export interface ActivityDrawerProps {
  activityTypesById: Map<string, ActivityType>;
  projectsById: Map<string, Project>;
  paymentLabelsById: Map<string, { id: string; name: string }>;
  allActivities: Activity[];
  dailyStartedAt?: string;
}

type EditorMode = "normal" | "payment";
type PlacementMode = "after" | "child";

function findDeepestOngoing(activities: Activity[], activityTypesById: Map<string, ActivityType>): Activity | null {
  const nonSleep = activities.filter((a) => {
    if (!a.typeId) return true;
    return !(activityTypesById.get(a.typeId)?.isSleep);
  });
  const ongoing = nonSleep.filter((a) => a.endedAt === null);
  if (ongoing.length === 0) return null;
  const ids = new Set(ongoing.map((a) => a.id));
  const leaves = ongoing.filter((a) => !ongoing.some((b) => b.parentId === a.id));
  const candidates = leaves.length > 0 ? leaves : ongoing;
  return candidates.reduce<Activity | null>((best, cur) => {
    if (!best) return cur;
    return cur.startedAt > best.startedAt ? cur : best;
  }, null);
}

function findParent(activities: Activity[], child: Activity): Activity | null {
  if (!child.parentId) return null;
  return activities.find((a) => a.id === child.parentId) ?? null;
}

/** ISO 文字列を HH:MM 形式に変換。 */
function toHHMM(iso: string): string {
  return iso.slice(11, 16);
}

/** 変更有無の判定に使うフォームスナップショット入力。 */
interface FormSnapshotInput {
  title: string;
  body: string;
  typeId: ActivityTypeId | null;
  startInput: string;
  endInput: string;
  editorMode: EditorMode;
  payments: PaymentRow[];
  projectIds: ProjectId[];
}

/**
 * フォームの内容を安定した文字列に変換する（変更なしキャンセルの判定に使う・新規④）。
 * payments のランダム key は変更判定に無関係なので除外する。
 */
function buildFormSnapshot(input: FormSnapshotInput): string {
  return JSON.stringify({
    title: input.title,
    body: input.body,
    typeId: input.typeId,
    startInput: input.startInput,
    endInput: input.endInput,
    editorMode: input.editorMode,
    payments: input.payments.map((p) => ({
      amount: p.amount,
      paidAt: p.paidAt,
      methodId: p.methodId,
      labelId: p.labelId,
      note: p.note,
    })),
    projectIds: input.projectIds,
  });
}

export function ActivityDrawer({
  activityTypesById,
  projectsById,
  paymentLabelsById,
  allActivities,
  dailyStartedAt,
}: ActivityDrawerProps): React.ReactElement | null {
  const [intent, setIntent] = useAtom(drawerIntentAtom);
  const focusedDate = useAtomValue(focusedDateAtom);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [typeId, setTypeId] = useState<ActivityTypeId | null>(null);
  const [startInput, setStartInput] = useState("");
  const [endInput, setEndInput] = useState("");
  const [editorMode, setEditorMode] = useState<EditorMode>("normal");
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [projectIds, setProjectIds] = useState<ProjectId[]>([]);
  const [projectSearch, setProjectSearch] = useState("");
  const [placementMode, setPlacementMode] = useState<PlacementMode>("after");
  const [anchorId, setAnchorId] = useState<ActivityId | null>(null);
  const [anchorCompleted, setAnchorCompleted] = useState(false);
  const [showAnchorSelect, setShowAnchorSelect] = useState(false);
  /**
   * 編集モードでの parentId 管理（バグ⑥対応）。
   * edit 初期化時に既存の parentId を保持し、handleSave で使用する。
   * ユーザーが親を変更・解除できるよう編集ドロワーでも基準選択UIを表示する。
   */
  const [editParentId, setEditParentId] = useState<ActivityId | null>(null);
  const [showEditAnchorSelect, setShowEditAnchorSelect] = useState(false);
  const [showProjectRemoved, setShowProjectRemoved] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const sessionRef = useRef(newDrawerSession());
  const activityIdRef = useRef<ActivityId | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initializedIntentRef = useRef<typeof intent>(null);
  /** edit モードでドロワーを開いた時点のフォームスナップショット（変更なしキャンセル判定用・新規④）。 */
  const initialSnapshotRef = useRef<string>("");
  /**
   * 自動算出した開始時刻入力値（過去日デフォルトが後から確定したときの追従判定用・新規⑩）。
   * ユーザーが手入力した場合は startInput がこの値と一致しなくなるため、上書きしない。
   */
  const autoStartInputRef = useRef<string>("");

  const isOpen = intent !== null;
  const isCreate = intent?.mode === "create" || intent?.mode === "createSleep";
  const isEdit = intent?.mode === "edit";

  // ====== 初期化: create mode ======
  useEffect(() => {
    if (!isOpen || !isCreate) return;

    const isNewIntent = initializedIntentRef.current !== intent;
    // 明示的な開始時刻（新規⑨の子作成）があればそれを優先。
    // 無ければ過去日デフォルト（新規⑩: 見ているデイリーの開始時刻）を算出する。
    const explicitStart = intent.mode === "create" ? intent.startedAt : undefined;
    const defaultStart =
      explicitStart ??
      computeCreateDefaultStartedAt({
        focusedDate,
        today: todayYmd(),
        dailyStartedAt,
        nowIso: new Date().toISOString(),
      });
    const defaultDate = defaultStart.slice(0, 10);
    // 過去日デフォルト（見ているデイリーの開始時刻）が後から確定するケースに追従するための値。
    const pastDateDefault =
      explicitStart === undefined && focusedDate !== todayYmd() && dailyStartedAt
        ? dailyStartedAt
        : undefined;

    if (isNewIntent) {
      initializedIntentRef.current = intent;
      const session = newDrawerSession();
      sessionRef.current = session;
      activityIdRef.current = null;
      setConfirmCancel(false);
      setShowAnchorSelect(false);
      setShowProjectRemoved(false);
      setAnchorCompleted(false);

      const presetTitle = intent.mode === "create" ? (intent.presetTitle ?? "") : "";
      const presetTypeId = intent.mode === "create" ? (intent.presetTypeId ?? null) : null;
      const hasPreset = Boolean(presetTitle || presetTypeId);
      // 明示的な基準（新規⑨の子作成）が指定されていればそれを使う。
      const explicitAnchorId = intent.mode === "create" ? intent.anchorId : undefined;
      const explicitPlacement = intent.mode === "create" ? intent.placement : undefined;
      // shouldAutoAnchor: 「続けて追加」または プリセット起動の場合のみ anchor を自動選択する（§2.5.1）
      const shouldAutoAnchor = (intent.mode === "create" && intent.continueFromLast === true) || hasPreset;

      const autoAnchor = shouldAutoAnchor ? findDeepestOngoing(allActivities, activityTypesById) : null;
      const initialAnchorId = explicitAnchorId ?? autoAnchor?.id ?? null;
      setAnchorId(initialAnchorId);

      setTitle(intent.mode === "createSleep" ? "就寝" : presetTitle);
      setBody("");
      setTypeId(
        intent.mode === "createSleep"
          ? (Array.from(activityTypesById.values()).find((t) => t.isSleep)?.id ?? null)
          : (presetTypeId as ActivityTypeId | null),
      );
      const startInputValue = toDatetimeLocalInput(defaultStart);
      setStartInput(startInputValue);
      autoStartInputRef.current = startInputValue;
      setEndInput("");
      setEditorMode("normal");
      // 支払い時刻の既定＝アクティビティ開始の datetime-local（新規⑪c）
      setPayments([newPaymentRow(startInputValue)]);
      setProjectIds([]);
      setProjectSearch("");
      setPlacementMode(explicitPlacement ?? "after");

      // pre-image を同期的に記録してからアクティビティを作成する（TC-RBK-03: キャンセル時の確実な削除）
      const newId = newActivityId() as ActivityId;
      session.originals.set(newId, null);

      // 子として作成する場合は、空ドラフトを最初から基準の子として作る。
      // ルート兄弟として作ると §4.2（兄弟衝突）で基準の終了時刻を巻き込みかねないため。
      const emptyParentId =
        explicitPlacement === "child" ? (explicitAnchorId ?? null) : null;

      void (async () => {
        try {
          const draft = makeEmptyDraft();
          draft.id = newId;
          draft.title = "";
          draft.startedAt = defaultStart;
          draft.endedAt = null;
          draft.parentId = emptyParentId;
          const { saveActivityDraft } = await import("@/lib/db/activities");
          await saveActivityDraft({ draft });
          activityIdRef.current = newId;
        } catch {
          // DB がテストクリーンアップ等で閉じられた場合は無視する
        }
      })();
    } else {
      // 2 回目以降: allActivities / dailyStartedAt が揃ったらアンカーと payment date を更新
      // shouldAutoAnchor のときのみ anchor を後追いで付ける（＋ボタンでは後追いでも付けない）
      const presetTitle = intent?.mode === "create" ? (intent.presetTitle ?? "") : "";
      const presetTypeId = intent?.mode === "create" ? (intent.presetTypeId ?? null) : null;
      const hasPreset = Boolean(presetTitle || presetTypeId);
      const shouldAutoAnchor = (intent?.mode === "create" && intent.continueFromLast === true) || hasPreset;

      if (shouldAutoAnchor && anchorId === null && allActivities.length > 0) {
        const anchor = findDeepestOngoing(allActivities, activityTypesById);
        if (anchor) setAnchorId(anchor.id);
      }
      // 過去日デフォルト（見ているデイリーの開始時刻）が後から確定したら、
      // ユーザーが手入力していない限り開始時刻入力を追従させる（新規⑩）。
      if (pastDateDefault) {
        const newInput = toDatetimeLocalInput(pastDateDefault);
        if (startInput === autoStartInputRef.current && startInput !== newInput) {
          setStartInput(newInput);
          autoStartInputRef.current = newInput;
        }
      }
      // 過去日デフォルトが確定したら payment の先頭行も追従させる（focusedDate が過去日の場合のみ）
      if (focusedDate !== todayYmd() && dailyStartedAt && payments.length > 0) {
        const newDefaultLocal = toDatetimeLocalInput(dailyStartedAt);
        if (payments[0].paidAt !== newDefaultLocal) {
          setPayments((prev) => prev.map((p, i) => (i === 0 ? { ...p, paidAt: newDefaultLocal } : p)));
        }
      }
    }
  }, [isOpen, isCreate, intent, allActivities, dailyStartedAt, focusedDate]); // eslint-disable-line react-hooks/exhaustive-deps

  // ====== 初期化: edit mode ======
  useEffect(() => {
    if (!isOpen || !isEdit) return;
    if (initializedIntentRef.current === intent) return;
    initializedIntentRef.current = intent;

    const session = newDrawerSession();
    sessionRef.current = session;
    activityIdRef.current = null;
    setConfirmCancel(false);

    if (intent?.mode !== "edit") return;
    void (async () => {
      const existing = await db().activities.get(intent.activityId);
      if (!existing) return;
      activityIdRef.current = existing.id;
      // pre-image をスナップショット
      if (!session.originals.has(existing.id)) {
        session.originals.set(existing.id, { ...existing });
      }
      const initStart = toDatetimeLocalInput(existing.startedAt);
      const initEnd = existing.endedAt ? toDatetimeLocalInput(existing.endedAt) : "";
      // edit 初期化: paidAt が ISO 日時（"T" 含む）なら toDatetimeLocalInput で変換、
      // 日付のみ（旧データ length<=10）なら `${paidAt}T${開始時刻}` とする（新規⑪c）
      const startLocalTime = toDatetimeLocalInput(existing.startedAt).slice(11, 16);
      const initPayments: PaymentRow[] =
        existing.payments.length > 0
          ? existing.payments.map((p) => ({
              key: Math.random().toString(36).slice(2),
              amount: String(p.amount),
              paidAt: p.paidAt.includes("T")
                ? toDatetimeLocalInput(p.paidAt)
                : `${p.paidAt}T${startLocalTime}`,
              methodId: p.methodId ?? "",
              labelId: p.labelId ?? "",
              note: p.note ?? "",
            }))
          : [newPaymentRow(toDatetimeLocalInput(existing.startedAt))];
      setTitle(existing.title);
      setBody(existing.body ?? "");
      setTypeId(existing.typeId);
      setStartInput(initStart);
      setEndInput(initEnd);
      setEditorMode("normal");
      setPayments(initPayments);
      setProjectIds(existing.projectIds);
      setProjectSearch("");
      setPlacementMode("after");
      setAnchorId(null);
      setAnchorCompleted(false);
      // 編集モード: 既存の parentId を保持する（バグ⑥対応）
      setEditParentId(existing.parentId as ActivityId | null);
      // 変更なしキャンセル判定用に、開いた時点のフォームスナップショットを記録（新規④）
      initialSnapshotRef.current = buildFormSnapshot({
        title: existing.title,
        body: existing.body ?? "",
        typeId: existing.typeId,
        startInput: initStart,
        endInput: initEnd,
        editorMode: "normal",
        payments: initPayments,
        projectIds: existing.projectIds,
      });
    })();
  }, [isOpen, isEdit, intent]); // eslint-disable-line react-hooks/exhaustive-deps

  // ====== intent が null になったとき: リセット ======
  useEffect(() => {
    if (!isOpen) {
      initializedIntentRef.current = null;
    }
  }, [isOpen]);

  // ====== auto-save（edit mode）======
  const scheduleAutoSave = useCallback(
    (updates: Partial<{ title: string; body: string; typeId: ActivityTypeId | null; startedAt: string; endedAt: string | null }>) => {
      if (!isEdit || !activityIdRef.current) return;
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(async () => {
        const id = activityIdRef.current;
        if (!id) return;
        await db().activities.update(id, { ...updates, updatedAt: new Date().toISOString() });
      }, 300);
    },
    [isEdit],
  );

  function handleClose(): void {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    const session = sessionRef.current;
    sessionRef.current = newDrawerSession();
    activityIdRef.current = null;
    setConfirmCancel(false);
    setIntent(null);
    // create モードで保存前に閉じた場合はドラフトを削除する
    if (isCreate && session.originals.size > 0) {
      void rollbackSession(session);
    }
  }

  async function handleCancel(): Promise<void> {
    if (isEdit) {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      // 変更なしの場合は「変更を破棄しますか」を出さずにそのまま閉じる（新規④）
      const unchanged = currentFormSnapshot() === initialSnapshotRef.current;
      if (unchanged) {
        await rollbackSession(sessionRef.current); // 念のため（変更が無ければ no-op）
        handleClose();
        return;
      }
      // 即時ロールバック（TC-RBK-02: DB を元に戻す）してから確認ダイアログ表示（TC-RBK-04）
      // pre-image 取得
      const id = activityIdRef.current;
      const original = id ? sessionRef.current.originals.get(id) : undefined;
      await rollbackSession(sessionRef.current);
      // フォームも pre-image に戻す
      if (original) {
        setTitle(original.title);
        setBody(original.body ?? "");
      }
      setConfirmCancel(true);
      return;
    }
    await doRollback();
  }

  /** 現在のフォーム内容のスナップショット（変更なしキャンセル判定用・新規④）。 */
  function currentFormSnapshot(): string {
    return buildFormSnapshot({
      title,
      body,
      typeId,
      startInput,
      endInput,
      editorMode,
      payments,
      projectIds,
    });
  }

  async function doRollback(): Promise<void> {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    await rollbackSession(sessionRef.current);
    handleClose();
  }

  async function handleDelete(): Promise<void> {
    const id = activityIdRef.current;
    if (!id) { handleClose(); return; }
    await deleteActivity(id);
    handleClose();
  }

  /**
   * 現在のフォーム内容を DB に永続化する（ドロワーは閉じない）。
   * handleSave と handleCreateChild（子作成前の親保存）で共有する。
   */
  async function persistCurrentDraft(): Promise<void> {
    const id = activityIdRef.current;
    if (!id) return;

    const startIso = startInput ? fromDatetimeLocalInput(startInput) : new Date().toISOString();
    const endIso = endInput ? fromDatetimeLocalInput(endInput) : null;
    const startDate = startIso.slice(0, 10);
    const endDate = endIso ? endIso.slice(0, 10) : startDate;

    const draft = makeEmptyDraft();
    draft.id = id;
    draft.title = title;
    draft.body = body || null;
    draft.typeId = typeId;
    draft.startedAt = startIso;
    draft.endedAt = endIso;
    draft.projectIds = projectIds;
    draft.payments = payments
      .filter((p) => p.amount !== "")
      .map((p) => ({
        _key: p.key,
        amount: Number(p.amount),
        // paidAt は datetime-local → ISO 保存（新規⑪c）。日付のみ旧データは変換不要だが
        // PaymentRow.paidAt は常に datetime-local 形式で持つため fromDatetimeLocalInput で変換
        paidAt: p.paidAt ? fromDatetimeLocalInput(p.paidAt) : startIso,
        methodId: (p.methodId || undefined) as PaymentMethodId | undefined,
        labelId: (p.labelId || null) as PaymentLabelId | null,
        note: p.note || undefined,
        appliedFrom: startDate,
        appliedUntil: endDate,
      }));

    // 配置永続化: anchorId と placementMode から parentId を導出する（§2.5.3）
    if (isCreate) {
      if (placementMode === "child" && anchorId) {
        // 子に追加: anchor の子として作成（parentId = anchorId）。基準は未完了のまま。
        draft.parentId = anchorId;
      } else if (placementMode === "after" && anchor) {
        // 後ろに追加: anchor の兄弟として作成し、基準を完了する（endedAt = 新規の startedAt）
        draft.parentId = anchor.parentId;
        await completeActivity(anchor.id, startIso);
      } else {
        // anchor なし: ルートとして作成（parentId = null）
        draft.parentId = null;
      }
    } else if (isEdit) {
      // 編集モード: 編集ドロワーで変更した parentId を反映する（バグ⑥対応）
      // editParentId は edit 初期化時に既存の parentId で設定し、
      // ユーザーが親を変更・解除した場合も追跡する
      draft.parentId = editParentId;
    }

    await saveActivityDraft({ draft });
  }

  async function handleSave(): Promise<void> {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    const id = activityIdRef.current;
    if (!id) { handleClose(); return; }

    await persistCurrentDraft();
    // セッションをクリアして handleClose でのロールバックを防ぐ
    sessionRef.current = newDrawerSession();
    handleClose();
  }

  /**
   * 編集中のアクティビティを親として、子アクティビティの作成ドロワーを開く（新規⑨）。
   * 子のデフォルト開始時刻は「リアルタイム記録か／過去の記録の追加か」で決まる
   * （computeChildStartedAt）。
   */
  async function handleCreateChild(): Promise<void> {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    const id = activityIdRef.current;
    if (!id) return;

    // 親（編集中アクティビティ）の最新の編集内容を保存しておく（プロジェクト等の取りこぼし防止）
    await persistCurrentDraft();

    // 親の現在の時刻（フォーム値）と既存の子から、子のデフォルト開始時刻を算出する
    const parentStarted = startInput ? fromDatetimeLocalInput(startInput) : new Date().toISOString();
    const parentEnded = endInput ? fromDatetimeLocalInput(endInput) : null;
    const children = await listChildren(id);
    const childStart = computeChildStartedAt(
      { startedAt: parentStarted, endedAt: parentEnded },
      children,
      new Date().toISOString(),
    );

    // 親の編集はすでに永続化済みなので、ロールバック対象から外して作成ドロワーへ切り替える
    sessionRef.current = newDrawerSession();
    setIntent({ mode: "create", anchorId: id, placement: "child", startedAt: childStart });
  }

  function handlePlacementMode(mode: PlacementMode): void {
    setPlacementMode(mode);
    setAnchorCompleted(mode === "after");
  }

  function handleTitleChange(v: string): void {
    setTitle(v);
    scheduleAutoSave({ title: v });
  }

  function handleBodyChange(v: string): void {
    setBody(v);
    scheduleAutoSave({ body: v });
  }

  function handleTypeChange(id: ActivityTypeId | null): void {
    setTypeId(id);
    scheduleAutoSave({ typeId: id });
  }

  function handleStartChange(v: string): void {
    setStartInput(v);
    if (v) scheduleAutoSave({ startedAt: fromDatetimeLocalInput(v) });
  }

  function handleEndChange(v: string): void {
    setEndInput(v);
    scheduleAutoSave({ endedAt: v ? fromDatetimeLocalInput(v) : null });
  }

  function handleAddPayment(): void {
    // 支払い時刻の既定＝アクティビティ開始の datetime-local（新規⑪c）
    const defaultLocal = startInput || (dailyStartedAt ? toDatetimeLocalInput(dailyStartedAt) : `${focusedDate}T00:00`);
    setPayments((prev) => [...prev, newPaymentRow(defaultLocal)]);
  }

  function handleToggleProject(pid: ProjectId): void {
    setProjectIds((prev) =>
      prev.includes(pid) ? prev.filter((p) => p !== pid) : [...prev, pid],
    );
  }

  // サジェスト: 選択済みを除外
  const allProjects = Array.from(projectsById.values());
  const suggestedProjects = (
    projectSearch
      ? allProjects.filter((p) => p.title.includes(projectSearch))
      : allProjects.slice(0, 5)
  ).filter((p) => !projectIds.includes(p.id as ProjectId));

  const anchor = anchorId ? allActivities.find((a) => a.id === anchorId) : null;
  const anchorParent = anchor ? findParent(allActivities, anchor) : null;

  const activityTypes = Array.from(activityTypesById.values()).filter((t) => {
    if (intent?.mode === "createSleep") return t.isSleep;
    return !t.isSleep;
  });

  // 配置イメージ（要件の並び: 名前→支払いモード+種類→時刻→配置→メモ。時刻フィールドの下に描画する）
  const placementSection = isCreate ? (
    <div className="mb-4 p-3 border border-border rounded-xl bg-surface-sunken">
      <div className="text-[10px] font-semibold tracking-[.1em] text-text-tertiary uppercase mb-2">
        配置
      </div>
      <div className="text-[11px] font-semibold tracking-[.08em] text-text-secondary mb-2">
        配置イメージ
      </div>

      {anchor ? (
        <>
          {/* アンカー親（ルート）表示 */}
          {anchorParent && (
            <button
              type="button"
              onClick={() => setShowAnchorSelect(true)}
              className="w-full text-left p-2 rounded-lg bg-surface border border-border mb-1 cursor-pointer text-xs text-text-tertiary flex items-center justify-between"
            >
              <span>{anchorParent.title}</span>
              <span className="font-mono">{toHHMM(anchorParent.startedAt)}</span>
            </button>
          )}

          {/* アンカー本体 */}
          <button
            type="button"
            onClick={() => setShowAnchorSelect(true)}
            className="w-full text-left p-2 rounded-lg bg-surface border border-border mb-2 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{anchor.title}</span>
              <span className="text-xs text-text-tertiary font-mono">{toHHMM(anchor.startedAt)}</span>
            </div>
            {anchorCompleted && (
              <span className="text-[10px] text-text-tertiary">完了済み</span>
            )}
          </button>

          {placementMode === "after" && (
            <div className="text-[10px] text-orange-500 mb-2">更新</div>
          )}

          <div className="flex gap-2 mb-2">
            <button
              type="button"
              onClick={() => handlePlacementMode("child")}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                placementMode === "child"
                  ? "border-accent-500 bg-accent-50 text-accent-600"
                  : "border-border bg-surface text-text-secondary"
              }`}
            >
              子に追加
            </button>
            <button
              type="button"
              onClick={() => handlePlacementMode("after")}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                placementMode === "after"
                  ? "border-accent-500 bg-accent-50 text-accent-600"
                  : "border-border bg-surface text-text-secondary"
              }`}
            >
              後ろに追加
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAnchorSelect(true)}
            className="text-xs text-accent-600 cursor-pointer border-0 bg-transparent underline"
          >
            基準を変更
          </button>
        </>
      ) : (
        <>
          <div className="flex gap-2 mb-2">
            <div className="flex-1 py-1.5 rounded-lg text-xs font-medium border border-border bg-surface text-text-secondary text-center">子に追加</div>
            <div className="flex-1 py-1.5 rounded-lg text-xs font-medium border border-accent-500 bg-accent-50 text-accent-600 text-center">後ろに追加</div>
          </div>
          {/* 基準未選択時: 任意で基準を選べる（要件「前のアクティビティを基準に指定できる」）*/}
          <button
            type="button"
            onClick={() => setShowAnchorSelect(true)}
            aria-label="基準を選択"
            className="text-xs text-accent-600 cursor-pointer border-0 bg-transparent underline"
          >
            基準を選択
          </button>
        </>
      )}

      {/* 共通の親ラベル（TC-AAB-01: create モード中は常時表示） */}
      <div className="text-[10px] text-text-tertiary mt-1">共通の親</div>

      {!showProjectRemoved ? (
        <button
          type="button"
          onClick={() => setShowProjectRemoved(true)}
          className="mt-2 text-xs text-text-tertiary cursor-pointer border-0 bg-transparent underline block"
        >
          プロジェクトを解除
        </button>
      ) : (
        <div className="mt-2 text-xs text-text-tertiary">プロジェクト外</div>
      )}
    </div>
  ) : null;

  return (
    <>
      {/* シート見出し「アクティビティを追加」は廃止（バグ③）。title 未指定で閉じるボタンのみ表示。 */}
      <BottomSheet
        open={isOpen}
        onClose={handleClose}
        maxHeight="92dvh"
      >
        {isOpen && <div className="px-4 pb-6">
          {/* ====== アクティビティ名（大見出し・最上部）======
              「アクティビティ名」ラベルは廃止し、入力欄自体を大見出しとする（バグ③）。
              プレースホルダは「無題のアクティビティ」。aria-label でアクセシビリティは維持。 */}
          <div className="mb-5">
            <input
              id="drawer-title"
              aria-label="アクティビティ名"
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="無題のアクティビティ"
              className="w-full py-3.5 px-3 border border-border-strong rounded-xl text-xl font-medium bg-surface text-text-primary outline-none box-border"
            />
          </div>

          {/* ====== モード切替（左右セグメントスイッチ・バグ④）====== */}
          {intent?.mode !== "createSleep" && (
            <div className="flex gap-0 mb-4 p-0.5 rounded-lg border border-border bg-surface-sunken w-fit">
              <button
                type="button"
                onClick={() => setEditorMode("normal")}
                aria-pressed={editorMode === "normal"}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  editorMode === "normal"
                    ? "bg-accent-500 text-white"
                    : "bg-transparent text-text-secondary"
                }`}
              >
                通常モード
              </button>
              <button
                type="button"
                onClick={() => setEditorMode("payment")}
                aria-pressed={editorMode === "payment"}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  editorMode === "payment"
                    ? "bg-accent-500 text-white"
                    : "bg-transparent text-text-secondary"
                }`}
              >
                支払いモード
              </button>
            </div>
          )}

          {/* ====== 種類 ====== */}
          {activityTypes.length > 0 && (
            <div className="mb-4">
              <div className="text-[11px] font-semibold tracking-[.1em] text-text-tertiary uppercase mb-2">種類</div>
              <div className="flex flex-wrap gap-1.5">
                {activityTypes.map((t) => {
                  const isSelected = typeId === t.id;
                  const kind = inferKind(t.name);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleTypeChange(isSelected ? null : (t.id as ActivityTypeId))}
                      className={`flex items-center gap-1 py-1.5 px-2.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        isSelected
                          ? "border-accent-500 bg-accent-50 text-accent-600"
                          : "border-border bg-surface text-text-secondary"
                      }`}
                    >
                      <KindIcon kindId={kind} size={12} />
                      {t.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* edit モード: 親（基準）アクティビティの指定・変更・解除（バグ⑥対応） */}
          {isEdit && (
            <div className="mb-3 p-3 border border-border rounded-xl bg-surface-sunken">
              <div className="text-[10px] font-semibold tracking-[.1em] text-text-tertiary uppercase mb-2">
                親（基準）
              </div>
              {editParentId ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs text-text-secondary flex-1 min-w-0 truncate">
                    {allActivities.find((a) => a.id === editParentId)?.title ?? editParentId}
                  </span>
                  <button
                    type="button"
                    aria-label="親を変更"
                    onClick={() => setShowEditAnchorSelect(true)}
                    className="text-xs text-accent-600 cursor-pointer border-0 bg-transparent underline shrink-0"
                  >
                    変更
                  </button>
                  <button
                    type="button"
                    aria-label="親を解除"
                    onClick={() => setEditParentId(null)}
                    className="text-xs text-red-500 cursor-pointer border-0 bg-transparent underline shrink-0"
                  >
                    解除
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  aria-label="親を指定する"
                  onClick={() => setShowEditAnchorSelect(true)}
                  className="text-xs text-accent-600 cursor-pointer border-0 bg-transparent underline block"
                >
                  親を指定する
                </button>
              )}
            </div>
          )}

          {/* 子アクティビティを作成（新規⑨）: このアクティビティを親とした作成ドロワーを開く */}
          {isEdit && (
            <button
              type="button"
              onClick={() => void handleCreateChild()}
              className="mb-4 w-full py-2 rounded-lg border border-dashed border-accent-300 text-sm font-medium text-accent-600 cursor-pointer bg-transparent flex items-center justify-center gap-1"
            >
              <span aria-hidden="true">＋</span>子アクティビティを作成
            </button>
          )}

          {/* ====== 支払いモード UI ====== */}
          {editorMode === "payment" && (
            <div className="mb-4 p-3 border border-border rounded-xl bg-surface-sunken">
              <div className="text-[11px] font-semibold tracking-[.1em] text-text-tertiary uppercase mb-2">支払い</div>

              {payments.map((p, i) => (
                <div key={p.key} className={`space-y-2 ${i > 0 ? "mt-3 pt-3 border-t border-border" : ""}`}>
                  {i === 0 ? (
                    <>
                      <div>
                        <label htmlFor={`payment-amount-${i}`}>
                          <span className="text-[10px] text-text-tertiary font-medium">金額</span>
                        </label>
                        <input
                          id={`payment-amount-${i}`}
                          type="number"
                          aria-label="金額"
                          value={p.amount}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPayments((prev) => prev.map((row, idx) => idx === i ? { ...row, amount: val } : row));
                          }}
                          placeholder="0"
                          className="w-full py-2 px-3 border border-border rounded-lg text-sm bg-surface outline-none box-border"
                        />
                      </div>
                      {/* 支払い時刻: 日付欄＋時刻欄に分割（新規⑪c）*/}
                      <div>
                        <label>
                          <span className="text-[10px] text-text-tertiary font-medium">支払い時刻</span>
                        </label>
                        <div className="flex gap-1 mt-1">
                          <input
                            type="date"
                            aria-label="支払い時刻 日付"
                            value={splitDateTime(p.paidAt).date}
                            onChange={(e) => {
                              const newDate = e.target.value;
                              const newLocal = joinDateTime(newDate, splitDateTime(p.paidAt).time || "00:00");
                              setPayments((prev) => prev.map((row, idx) => idx === i ? { ...row, paidAt: newLocal } : row));
                            }}
                            className="flex-1 min-w-0 py-2 px-2 border border-border rounded-lg text-sm bg-surface outline-none box-border"
                          />
                          <input
                            type="time"
                            aria-label="支払い時刻 時刻"
                            value={splitDateTime(p.paidAt).time}
                            onChange={(e) => {
                              const newTime = e.target.value;
                              const newLocal = joinDateTime(splitDateTime(p.paidAt).date, newTime);
                              setPayments((prev) => prev.map((row, idx) => idx === i ? { ...row, paidAt: newLocal } : row));
                            }}
                            className="flex-1 min-w-0 py-2 px-2 border border-border rounded-lg text-sm bg-surface outline-none box-border"
                          />
                        </div>
                      </div>
                      <div>
                        <label htmlFor={`payment-method-${i}`}>
                          <span className="text-[10px] text-text-tertiary font-medium">支払い方法</span>
                        </label>
                        <select
                          id={`payment-method-${i}`}
                          aria-label="支払い方法"
                          value={p.methodId}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPayments((prev) => prev.map((row, idx) => idx === i ? { ...row, methodId: val } : row));
                          }}
                          className="w-full py-2 px-3 border border-border rounded-lg text-sm bg-surface outline-none box-border"
                        >
                          <option value="">選択...</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor={`payment-label-${i}`}>
                          <span className="text-[10px] text-text-tertiary font-medium">カテゴリ</span>
                        </label>
                        <select
                          id={`payment-label-${i}`}
                          aria-label="カテゴリ"
                          value={p.labelId}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPayments((prev) => prev.map((row, idx) => idx === i ? { ...row, labelId: val } : row));
                          }}
                          className="w-full py-2 px-3 border border-border rounded-lg text-sm bg-surface outline-none box-border"
                        >
                          <option value="">未分類</option>
                          {Array.from(paymentLabelsById.values()).map((l) => (
                            <option key={l.id} value={l.id}>{l.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor={`payment-note-${i}`}>
                          <span className="text-[10px] text-text-tertiary font-medium">メモ</span>
                        </label>
                        <input
                          id={`payment-note-${i}`}
                          type="text"
                          aria-label="メモ"
                          value={p.note}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPayments((prev) => prev.map((row, idx) => idx === i ? { ...row, note: val } : row));
                          }}
                          placeholder="補足メモ"
                          className="w-full py-2 px-3 border border-border rounded-lg text-sm bg-surface outline-none box-border"
                        />
                      </div>
                    </>
                  ) : (
                    <div>
                      <label htmlFor={`payment-amount-${i}`}>
                        <span className="text-[10px] text-text-tertiary font-medium">金額</span>
                      </label>
                      <input
                        id={`payment-amount-${i}`}
                        type="number"
                        aria-label="金額"
                        value={p.amount}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPayments((prev) => prev.map((row, idx) => idx === i ? { ...row, amount: val } : row));
                        }}
                        placeholder="0"
                        className="w-full py-2 px-3 border border-border rounded-lg text-sm bg-surface outline-none box-border"
                      />
                    </div>
                  )}
                </div>
              ))}

              {payments.length > 1 && (
                <div className="mt-2 text-xs text-text-tertiary">他{payments.length - 1}件</div>
              )}

              <button
                type="button"
                aria-label="支払いを追加"
                onClick={handleAddPayment}
                className="mt-3 w-full py-1.5 rounded-lg border border-dashed border-border text-xs text-text-secondary cursor-pointer bg-transparent"
              >
                支払いを追加
              </button>
            </div>
          )}

          {/* ====== 開始/終了時刻（日付欄＋時刻欄に分割・新規⑪a）====== */}
          <div className="flex gap-2 mb-4">
            <div className="flex-1">
              <div className="text-[10px] font-semibold tracking-[.1em] text-text-tertiary uppercase mb-1">開始</div>
              <div className="flex gap-1">
                <input
                  type="date"
                  aria-label="開始 日付"
                  value={splitDateTime(startInput).date}
                  onChange={(e) => {
                    const newDate = e.target.value;
                    handleStartChange(joinDateTime(newDate, splitDateTime(startInput).time || "00:00"));
                  }}
                  className="flex-1 min-w-0 py-2 px-1.5 border border-border-strong rounded-lg text-xs bg-surface outline-none box-border"
                />
                <input
                  type="time"
                  aria-label="開始 時刻"
                  value={splitDateTime(startInput).time}
                  onChange={(e) => {
                    const newTime = e.target.value;
                    handleStartChange(joinDateTime(splitDateTime(startInput).date, newTime));
                  }}
                  className="flex-1 min-w-0 py-2 px-1.5 border border-border-strong rounded-lg text-xs bg-surface outline-none box-border"
                />
              </div>
            </div>
            <div className="flex-1">
              <div className="text-[10px] font-semibold tracking-[.1em] text-text-tertiary uppercase mb-1">終了</div>
              <div className="flex gap-1">
                <input
                  type="date"
                  aria-label="終了 日付"
                  value={splitDateTime(endInput).date}
                  onChange={(e) => {
                    const newDate = e.target.value;
                    if (!newDate) {
                      handleEndChange("");
                    } else {
                      handleEndChange(joinDateTime(newDate, splitDateTime(endInput).time || "00:00"));
                    }
                  }}
                  className="flex-1 min-w-0 py-2 px-1.5 border border-border-strong rounded-lg text-xs bg-surface outline-none box-border"
                />
                <input
                  type="time"
                  aria-label="終了 時刻"
                  value={splitDateTime(endInput).time}
                  onChange={(e) => {
                    const newTime = e.target.value;
                    if (!newTime && !splitDateTime(endInput).date) {
                      handleEndChange("");
                    } else {
                      const date = splitDateTime(endInput).date || splitDateTime(startInput).date;
                      handleEndChange(joinDateTime(date, newTime));
                    }
                  }}
                  className="flex-1 min-w-0 py-2 px-1.5 border border-border-strong rounded-lg text-xs bg-surface outline-none box-border"
                />
              </div>
            </div>
          </div>

          {/* ====== 配置イメージ（時刻の下に配置）====== */}
          {placementSection}

          {/* ====== メモ（normal モードのみ）====== */}
          {editorMode === "normal" && (
            <div className="mb-4">
              <label htmlFor="drawer-body">
                <div className="text-[11px] font-semibold tracking-[.1em] text-text-tertiary uppercase mb-1.5">メモ</div>
              </label>
              <textarea
                id="drawer-body"
                aria-label="メモ"
                value={body}
                onChange={(e) => handleBodyChange(e.target.value)}
                placeholder="補足メモを入力"
                rows={4}
                className="w-full py-2.5 px-3 border border-border-strong rounded-lg text-sm bg-surface text-text-primary outline-none box-border resize-y"
              />
            </div>
          )}

          {/* ====== プロジェクト ====== */}
          <div className="mb-4">
            <div className="text-[11px] font-semibold tracking-[.1em] text-text-tertiary uppercase mb-2">プロジェクト</div>

            <div className="text-[10px] text-text-tertiary mb-1">サジェスト</div>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {suggestedProjects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleToggleProject(p.id as ProjectId)}
                  className="py-1 px-2.5 rounded-pill text-xs font-medium border border-border bg-surface text-text-secondary cursor-pointer"
                >
                  {p.title}
                </button>
              ))}
            </div>

            <label htmlFor="drawer-project-search">
              <span className="text-[10px] text-text-tertiary">検索</span>
            </label>
            <input
              id="drawer-project-search"
              type="text"
              aria-label="プロジェクト検索"
              value={projectSearch}
              onChange={(e) => setProjectSearch(e.target.value)}
              placeholder="プロジェクト名で検索"
              className="w-full py-1.5 px-2.5 border border-border rounded-lg text-xs bg-surface outline-none box-border"
            />

            {/* 直接指定済みプロジェクト */}
            {projectIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {projectIds.map((pid) => {
                  const p = projectsById.get(pid);
                  return p ? (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => setProjectIds((prev) => prev.filter((id) => id !== pid))}
                      className="flex items-center gap-1 py-1 px-2 rounded-pill text-xs font-medium bg-accent-50 text-accent-600 border border-accent-200 cursor-pointer"
                    >
                      {p.title} <span>×</span>
                    </button>
                  ) : null;
                })}
              </div>
            )}

            {/* 継承プロジェクト（常時表示・削除不可）*/}
            <div className="mt-2 text-[10px] text-text-tertiary opacity-50">継承プロジェクト</div>
          </div>

          {/* ====== キャンセル / 削除 / 保存 ====== */}
          <div className="mt-4 pt-4 border-t border-border flex gap-2">
            <button
              type="button"
              onClick={() => void handleCancel()}
              className="flex-1 py-2.5 rounded-lg border border-border bg-surface text-text-secondary text-sm font-medium cursor-pointer"
            >
              キャンセル
            </button>
            {isEdit && (
              <button
                type="button"
                onClick={() => void handleDelete()}
                className="flex-1 py-2.5 rounded-lg border border-red-300 bg-red-50 text-red-600 text-sm font-medium cursor-pointer"
              >
                削除
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSave()}
              className="flex-1 py-2.5 rounded-lg border border-accent-500 bg-accent-500 text-white text-sm font-medium cursor-pointer"
            >
              {isCreate ? "追加" : "保存"}
            </button>
          </div>
        </div>}
      </BottomSheet>

      {/* 基準アクティビティ選択ポップアップ */}
      {showAnchorSelect && (
        <>
          <div
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 500 }}
            onClick={() => setShowAnchorSelect(false)}
          />
          <div
            style={{
              position: "fixed",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              zIndex: 501,
              background: "#fff",
              borderRadius: 16,
              padding: "24px 20px",
              width: "min(320px, calc(100vw - 32px))",
              maxHeight: "60vh",
              overflowY: "auto",
            }}
          >
            <p style={{ margin: "0 0 8px", fontWeight: 600, fontSize: 14 }}>基準アクティビティを選択</p>
            <p style={{ margin: "0 0 12px", fontSize: 13, color: "#666" }}>追加先を選択</p>
            {allActivities
              .filter((a) => {
                if (!a.typeId) return true;
                return !(activityTypesById.get(a.typeId)?.isSleep);
              })
              .map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => { setAnchorId(a.id); setShowAnchorSelect(false); }}
                  style={{
                    display: "block",
                    width: "100%",
                    padding: "8px 12px",
                    cursor: "pointer",
                    borderRadius: 8,
                    border: "1px solid #e5e7eb",
                    marginBottom: 8,
                    background: anchorId === a.id ? "#eff6ff" : "#fff",
                    textAlign: "left",
                    fontSize: 13,
                  }}
                >
                  {a.title}
                </button>
              ))}
          </div>
        </>
      )}

      {/* 編集モード: 親（基準）アクティビティ選択ポップアップ（バグ⑥対応） */}
      {showEditAnchorSelect && (
        <>
          <div
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 500 }}
            onClick={() => setShowEditAnchorSelect(false)}
          />
          <div
            style={{
              position: "fixed",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              zIndex: 501,
              background: "#fff",
              borderRadius: 16,
              padding: "24px 20px",
              width: "min(320px, calc(100vw - 32px))",
              maxHeight: "60vh",
              overflowY: "auto",
            }}
          >
            <p style={{ margin: "0 0 8px", fontWeight: 600, fontSize: 14 }}>親アクティビティを選択</p>
            <p style={{ margin: "0 0 12px", fontSize: 13, color: "#666" }}>このアクティビティの親を指定します</p>
            {allActivities
              .filter((a) => {
                // 自身・睡眠・子孫は除外する（循環防止: バグ⑥）
                if (a.id === activityIdRef.current) return false;
                if (a.typeId && activityTypesById.get(a.typeId)?.isSleep) return false;
                // 子孫（自身を祖先として持つもの）を除外する
                let cur: ActivityId | null = a.parentId as ActivityId | null;
                while (cur !== null) {
                  if (cur === activityIdRef.current) return false;
                  const parent = allActivities.find((p) => p.id === cur);
                  cur = parent?.parentId as ActivityId | null ?? null;
                }
                return true;
              })
              .map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => { setEditParentId(a.id as ActivityId); setShowEditAnchorSelect(false); }}
                  style={{
                    display: "block",
                    width: "100%",
                    padding: "8px 12px",
                    cursor: "pointer",
                    borderRadius: 8,
                    border: "1px solid #e5e7eb",
                    marginBottom: 8,
                    background: editParentId === a.id ? "#eff6ff" : "#fff",
                    textAlign: "left",
                    fontSize: 13,
                  }}
                >
                  {a.title}
                </button>
              ))}
          </div>
        </>
      )}

      {/* キャンセル確認ダイアログ */}
      {confirmCancel && (
        <>
          <div
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 500 }}
            onClick={() => setConfirmCancel(false)}
          />
          <div
            style={{
              position: "fixed",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              zIndex: 501,
              background: "#fff",
              borderRadius: 16,
              padding: "24px 20px",
              width: "min(320px, calc(100vw - 32px))",
            }}
          >
            <p style={{ margin: "0 0 16px", fontWeight: 600, fontSize: 15 }}>変更を破棄しますか</p>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                style={{ flex: 1, padding: "10px", borderRadius: 8, border: "1px solid #e5e7eb", background: "transparent", cursor: "pointer", fontSize: 13 }}
              >
                続けて編集
              </button>
              <button
                type="button"
                onClick={handleClose}
                style={{ flex: 1, padding: "10px", borderRadius: 8, border: "none", background: "#ef4444", color: "white", cursor: "pointer", fontSize: 13, fontWeight: 600 }}
              >
                破棄する
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
