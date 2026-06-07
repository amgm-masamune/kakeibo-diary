"use client";

/**
 * @deprecated R4 以降、起床フローは確認ダイアログなしで `startDayByWakeUp` が直接実行される。
 * このコンポーネントは使用されていない。削除予定。
 */

import type React from "react";
import {
  startDayByWakeUpExistingSleep,
  startDayByWakeUpNewSleep,
} from "@/lib/db/dailies";
import { formatTime } from "@/lib/formatters";
import { isWithin24h } from "@/lib/domain/sleep-helpers";
import type { Activity, ActivityTypeId, DailyId } from "@/lib/domain/types";

/** StartDayDialog のプロパティ。 */
export interface StartDayDialogProps {
  open: boolean;
  /** 最新の未完了睡眠（null = 前回の就寝なし） */
  latestSleep: Activity | null;
  /** 就寝種類ID */
  sleepTypeId: string | null;
  /** 現在時刻ISO */
  now: string;
  /** dailyId と、新規作成された睡眠IDを渡す（既存睡眠から起床の場合は sleepId なし）。 */
  onConfirm: (dailyId: string, sleepId?: string) => void;
  onCancel: () => void;
}

/**
 * 「1日を始める（起床）」フローのモーダルダイアログ。
 * 前回の就寝状況に応じて分岐した確認UIを提供する。
 */
export function StartDayDialog({
  open,
  latestSleep,
  sleepTypeId,
  now,
  onConfirm,
  onCancel,
}: StartDayDialogProps): React.ReactElement | null {
  if (!open) return null;

  const hasOngoingSleep = latestSleep !== null;
  const within24h = hasOngoingSleep && isWithin24h(latestSleep.startedAt, now);

  async function handleConfirmExistingSleep(): Promise<void> {
    if (!latestSleep) return;
    const dailyId = await startDayByWakeUpExistingSleep(latestSleep.id, now);
    onConfirm(dailyId as string);
  }

  async function handleConfirmNewSleepInPrevDaily(): Promise<void> {
    if (!sleepTypeId) return;
    const { dailyId, sleepId } = await startDayByWakeUpNewSleep(sleepTypeId as ActivityTypeId, now);
    onConfirm(dailyId as string, sleepId as string);
  }

  async function handleConfirmStandaloneSleep(): Promise<void> {
    if (!sleepTypeId) return;
    const { dailyId, sleepId } = await startDayByWakeUpNewSleep(sleepTypeId as ActivityTypeId, now);
    onConfirm(dailyId as string, sleepId as string);
  }

  return (
    <>
      {/* オーバーレイ */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.45)",
          zIndex: 300,
        }}
        onClick={onCancel}
      />

      {/* ダイアログ本体 */}
      <div
        role="dialog"
        aria-modal="true"
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          zIndex: 301,
          background: "#fff",
          borderRadius: 18,
          boxShadow: "0 8px 40px rgba(0,0,0,0.18)",
          padding: "28px 24px 24px",
          width: "min(360px, calc(100vw - 32px))",
        }}
      >
        {hasOngoingSleep ? (
          <OngoingSleepContent
            latestSleep={latestSleep}
            within24h={within24h}
            onConfirm={() => void handleConfirmExistingSleep()}
            onNewSleep={() => void handleConfirmStandaloneSleep()}
            onCancel={onCancel}
          />
        ) : (
          <CompletedSleepContent
            onCreateInPrevDaily={() => void handleConfirmNewSleepInPrevDaily()}
            onCreateAlone={() => void handleConfirmStandaloneSleep()}
            onCancel={onCancel}
          />
        )}
      </div>
    </>
  );
}

// ── サブコンポーネント ────────────────────────────────────────────

interface OngoingSleepContentProps {
  latestSleep: Activity;
  within24h: boolean;
  onConfirm: () => void;
  onNewSleep: () => void;
  onCancel: () => void;
}

/** 未完了の就寝がある場合のコンテンツ。 */
function OngoingSleepContent({
  latestSleep,
  within24h,
  onConfirm,
  onNewSleep,
  onCancel,
}: OngoingSleepContentProps): React.ReactElement {
  const sleepTime = formatTime(latestSleep.startedAt);
  return (
    <>
      <p style={{ margin: "0 0 20px", fontSize: 15, lineHeight: 1.6 }}>
        {sleepTime}から起床します
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <button
          type="button"
          onClick={onConfirm}
          style={primaryButtonStyle}
        >
          はい
        </button>
        {!within24h && (
          <button
            type="button"
            onClick={onNewSleep}
            style={secondaryButtonStyle}
          >
            別の就寝から起床
          </button>
        )}
        <button
          type="button"
          onClick={onCancel}
          style={cancelButtonStyle}
        >
          キャンセル
        </button>
      </div>
    </>
  );
}

interface CompletedSleepContentProps {
  onCreateInPrevDaily: () => void;
  onCreateAlone: () => void;
  onCancel: () => void;
}

/** 就寝が完了済み（前回の就寝なし）場合のコンテンツ。 */
function CompletedSleepContent({
  onCreateInPrevDaily,
  onCreateAlone,
  onCancel,
}: CompletedSleepContentProps): React.ReactElement {
  return (
    <>
      <p style={{ margin: "0 0 20px", fontSize: 15, lineHeight: 1.6 }}>
        就寝がありません。作成しますか？
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <button
          type="button"
          onClick={onCreateInPrevDaily}
          style={primaryButtonStyle}
        >
          昨日の睡眠を作成する
        </button>
        <button
          type="button"
          onClick={onCreateAlone}
          style={secondaryButtonStyle}
        >
          別の睡眠を作成する
        </button>
        <button
          type="button"
          onClick={onCancel}
          style={cancelButtonStyle}
        >
          キャンセル
        </button>
      </div>
    </>
  );
}

// ── スタイル定数 ─────────────────────────────────────────────────

const primaryButtonStyle: React.CSSProperties = {
  width: "100%",
  padding: "12px",
  borderRadius: 10,
  border: "none",
  background: "var(--kind-event-wake, #FFB300)",
  color: "white",
  fontSize: 14,
  fontWeight: 600,
  cursor: "pointer",
};

const secondaryButtonStyle: React.CSSProperties = {
  width: "100%",
  padding: "12px",
  borderRadius: 10,
  border: "1.5px solid var(--border, #e5e7eb)",
  background: "white",
  color: "var(--text-primary, #111)",
  fontSize: 14,
  fontWeight: 500,
  cursor: "pointer",
};

const cancelButtonStyle: React.CSSProperties = {
  width: "100%",
  padding: "11px",
  borderRadius: 10,
  border: "1px solid var(--border, #e5e7eb)",
  background: "transparent",
  color: "var(--text-secondary, #666)",
  fontSize: 13,
  cursor: "pointer",
};
