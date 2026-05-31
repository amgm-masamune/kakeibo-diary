"use client";
import React, { useState, useEffect } from "react";
import { useAtom } from "jotai";
import { dailyDrawerOpenAtom } from "@/state/ui";
import { updateDailyBody } from "@/lib/db/dailies";
import { formatTime } from "@/lib/formatters";
import type { Activity, DailyId, ResolvedDaily } from "@/lib/domain/types";

export interface DailyDrawerProps {
  daily: ResolvedDaily | undefined;
  /** startBoundary.kind=wake のとき: 前回の睡眠アクティビティ */
  sleepPrev: Activity | null;
  /** endBoundary.kind=wake のとき: 次の睡眠アクティビティ */
  sleepNext: Activity | null;
  /** 完了（確定）コールバック — ロールバックしない。オーバーレイ・完了ボタンで呼ばれる。 */
  onDone?: () => void;
  /** キャンセル（ロールバック）コールバック（TC-DAC-09） */
  onClose?: () => void;
}

/** 睡眠継続時間を "◯時間◯分" 形式で返す。 */
function sleepDurationLabel(startedAt: string, endedAt: string): string {
  const ms = Date.parse(endedAt) - Date.parse(startedAt);
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}分`;
  if (m === 0) return `${h}時間`;
  return `${h}時間${m}分`;
}

export function DailyDrawer({ daily, sleepPrev, sleepNext, onDone, onClose }: DailyDrawerProps): React.ReactElement | null {
  const [open, setOpen] = useAtom(dailyDrawerOpenAtom);

  function handleDone(): void {
    setOpen(false);
    onDone?.();
  }

  function handleClose(): void {
    setOpen(false);
    onClose?.();
  }

  const hasSleep = daily?.startKind === "wake" && sleepPrev !== null;

  // ローカルの起床/就寝時刻（HH:MM）
  const [wakeTime, setWakeTime] = useState<string>("");
  const [nextSleepTime, setNextSleepTime] = useState<string>("");

  // ローカルの日記本文
  const [body, setBody] = useState<string>("");

  // ドロワーが開いたときに初期値をセット
  useEffect(() => {
    if (!open) return;
    if (sleepPrev?.endedAt) {
      setWakeTime(formatTime(sleepPrev.endedAt));
    }
    if (sleepNext?.startedAt) {
      setNextSleepTime(formatTime(sleepNext.startedAt));
    }
    setBody(daily?.body ?? "");
  }, [open, sleepPrev, sleepNext, daily]);

  if (!open) return null;

  async function handleBodyChange(value: string): Promise<void> {
    setBody(value);
    if (daily?.id) {
      await updateDailyBody(daily.id as DailyId, value);
    }
  }

  return (
    <>
      {/* オーバーレイ: クリックで確定（ロールバックしない） */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.4)",
          zIndex: 200,
        }}
        onClick={handleDone}
      />

      {/* ドロワー本体 */}
      <div
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 201,
          background: "#fff",
          borderRadius: "22px 22px 0 0",
          boxShadow: "0 -4px 32px rgba(0,0,0,0.12)",
          maxHeight: "85vh",
          overflowY: "auto",
          padding: "24px 20px 40px",
        }}
      >
        {/* 閉じるハンドル */}
        <div
          style={{
            width: 40,
            height: 4,
            background: "#e0e0e0",
            borderRadius: 2,
            margin: "0 auto 20px",
          }}
        />

        {/* 睡眠情報セクション */}
        {hasSleep ? (
          <section style={{ marginBottom: 24 }}>
            <div
              style={{
                display: "flex",
                gap: 16,
                flexWrap: "wrap",
                marginBottom: 16,
                fontSize: 13,
                color: "var(--text-secondary, #666)",
              }}
            >
              {/* 前回の睡眠 */}
              <div>
                <div style={{ marginBottom: 2, fontWeight: 600, fontSize: 11 }}>前回の睡眠</div>
                <div>
                  {sleepPrev!.startedAt
                    ? `${formatTime(sleepPrev!.startedAt)} 〜 ${sleepPrev!.endedAt ? formatTime(sleepPrev!.endedAt) : "?"}`
                    : "—"}
                </div>
              </div>

              {/* 起床時間 */}
              <div>
                <div style={{ marginBottom: 2, fontWeight: 600, fontSize: 11 }}>起床時間</div>
                <div>
                  {sleepPrev!.endedAt
                    ? sleepDurationLabel(sleepPrev!.startedAt, sleepPrev!.endedAt)
                    : "—"}
                </div>
              </div>

              {/* 次の睡眠 */}
              <div>
                <div style={{ marginBottom: 2, fontWeight: 600, fontSize: 11 }}>次の睡眠</div>
                <div>
                  {sleepNext?.startedAt ? formatTime(sleepNext.startedAt) : "未記録"}
                </div>
              </div>
            </div>

            {/* 時刻編集フィールド */}
            <div style={{ display: "flex", gap: 16 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <input
                  type="time"
                  aria-label="起床"
                  value={wakeTime}
                  onChange={(e) => setWakeTime(e.target.value)}
                  style={{ padding: "6px 8px", borderRadius: 8, border: "1px solid #ddd" }}
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <input
                  type="time"
                  aria-label="就寝"
                  value={nextSleepTime}
                  onChange={(e) => setNextSleepTime(e.target.value)}
                  style={{ padding: "6px 8px", borderRadius: 8, border: "1px solid #ddd" }}
                />
              </div>
            </div>
          </section>
        ) : (
          /* 睡眠データなし: 点線プレースホルダー */
          <div
            style={{
              border: "2px dashed #ddd",
              borderRadius: 12,
              padding: "16px",
              textAlign: "center",
              color: "#999",
              marginBottom: 24,
              fontSize: 13,
            }}
          >
            起床/就寝を記録
          </div>
        )}

        {/* 日記セクション */}
        <section>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "var(--text-tertiary, #aaa)",
              letterSpacing: "0.08em",
              marginBottom: 8,
            }}
          >
            日記
          </div>
          <textarea
            value={body}
            onChange={(e) => handleBodyChange(e.target.value)}
            placeholder="今日の記録を残そう"
            style={{
              width: "100%",
              minHeight: 120,
              resize: "vertical",
              border: "1px solid #eee",
              borderRadius: 10,
              padding: "12px",
              fontSize: 14,
              lineHeight: 1.7,
              outline: "none",
              boxSizing: "border-box",
            }}
          />
        </section>

        {/* 完了ボタン: 確定して閉じる（ロールバックしない） */}
        <button
          type="button"
          onClick={handleDone}
          style={{
            marginTop: 20,
            width: "100%",
            padding: "12px",
            borderRadius: 10,
            border: "none",
            background: "var(--accent-500, #3b82f6)",
            color: "white",
            fontSize: 14,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          完了
        </button>

        {/* キャンセルボタン（TC-DAC-09: 起床フロー中断時のロールバック用） */}
        <button
          type="button"
          onClick={handleClose}
          style={{
            marginTop: 10,
            width: "100%",
            padding: "11px",
            borderRadius: 10,
            border: "1px solid #e5e7eb",
            background: "transparent",
            color: "var(--text-secondary, #666)",
            fontSize: 13,
            cursor: "pointer",
          }}
        >
          キャンセル
        </button>
      </div>
    </>
  );
}
