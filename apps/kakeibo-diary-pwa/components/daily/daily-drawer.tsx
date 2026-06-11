"use client";
import React, { useState, useEffect, useRef } from "react";
import { useAtom } from "jotai";
import { dailyDrawerOpenAtom } from "@/state/ui";
import {
  updateDailyTracked,
  updateDailySeparatorRefTracked,
  updateSeparatorTracked,
  createSeparatorTracked,
} from "@/lib/db/dailies";
import { newDrawerSession, rollbackSession } from "@/lib/db/activities";
import { findAdjacentDailies } from "@/lib/domain/daily-boundaries";
import { formatTime, localYmd, combineLocalDateTime } from "@/lib/formatters";
import { db } from "@/lib/db";
import type { Activity, ResolvedDaily, SeparatorId, DailyId } from "@/lib/domain/types";
import type { DrawerSession } from "@/lib/db/activities";

export interface DailyDrawerProps {
  /** 表示対象のデイリー（解決済み）。undefined の場合はドロワーを表示しない。 */
  daily: ResolvedDaily | undefined;
  /** 隣接判定（前/次のデイリー）に使う全デイリー（解決済み）。 */
  allDailies?: ResolvedDaily[];
  /**
   * 睡眠アクティビティ一覧。開始時刻が睡眠の完了時刻（起床=endedAt）と一致するか判定し、
   * 一致するとき開始時刻の右に🔗と睡眠名を表示する（新規①）。
   */
  sleepActivities?: Activity[];
  /** 完了（確定）コールバック — ロールバックしない。 */
  onDone?: () => void;
  /** キャンセル（ロールバック）コールバック（TC-DAC-09） */
  onClose?: () => void;
}

const WEEKDAY_JP = ["日", "月", "火", "水", "木", "金", "土"] as const;

/** ISO 文字列を HH:mm 形式（ローカル時刻）に変換する。 */
function toTimeInput(iso: string): string {
  return formatTime(iso);
}

/**
 * HH:mm + 基準 ISO 文字列から完全な ISO 文字列を生成する。
 * `<input type="time">` は HH:mm のみを返すため、日付部分は base から引き継ぐ。
 * 表示側（toTimeInput=formatTime）が **ローカル時刻**（getHours）で時分を読むため、
 * 書き込みも **ローカル時刻**（setHours）で行わなければ往復で値がずれる（タイムゾーンずれの原因）。
 */
function applyTimeToIso(base: string, hhmm: string): string {
  const d = new Date(base);
  const [h, m] = hhmm.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

/** 日付文字列（YYYY-MM-DD）から曜日インデックスを返す。 */
function weekdayIndex(dateStr: string): number {
  return new Date(`${dateStr}T00:00:00`).getDay();
}

const selectStyle: React.CSSProperties = {
  padding: "8px 10px",
  borderRadius: 8,
  border: "1px solid #ddd",
  fontSize: 14,
  background: "#fff",
  color: "var(--text-primary, #333)",
};

const timeInputStyle: React.CSSProperties = {
  padding: "8px 10px",
  borderRadius: 8,
  border: "1px solid #ddd",
  fontSize: 16,
};

const dateInputStyle: React.CSSProperties = {
  padding: "8px 10px",
  borderRadius: 8,
  border: "1px solid #ddd",
  fontSize: 14,
};

const sectionLabelStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  color: "var(--text-tertiary, #aaa)",
  letterSpacing: "0.08em",
  marginBottom: 6,
};

/**
 * デイリードロワー。
 * 開始時刻・終了時刻（進行中は点線プレースホルダ）・日記を編集する。
 * 隣接デイリーがある場合、開始/終了の境界を「共有（連動）」「＋新規追加（detach・gap）」から選べる（要件 §6.2）。
 * 編集内容は DrawerSession で追跡し、キャンセル時にロールバックする。
 */
export function DailyDrawer({
  daily,
  allDailies = [],
  sleepActivities = [],
  onDone,
  onClose,
}: DailyDrawerProps): React.ReactElement | null {
  const [open, setOpen] = useAtom(dailyDrawerOpenAtom);

  const [startInput, setStartInput] = useState<string>("");
  const [endInput, setEndInput] = useState<string>("");
  /** 開始境界の日付（YYYY-MM-DD）。新規⑪dで追加。 */
  const [startDateInput, setStartDateInput] = useState<string>("");
  /** 終了境界の日付（YYYY-MM-DD または ""）。新規⑪dで追加。 */
  const [endDateInput, setEndDateInput] = useState<string>("");
  const [body, setBody] = useState<string>("");
  /** 進行中デイリーの終了時刻を入力モードにしているか（プレースホルダをタップで切替）。 */
  const [endEditing, setEndEditing] = useState<boolean>(false);
  /**
   * 開始境界に紐づく睡眠アクティビティ（睡眠の起床=endedAt が開始時刻と一致するもの）。
   * ドロワーを開いた時点で確定し、🔗表示に使う（新規①）。
   */
  const [linkedSleep, setLinkedSleep] = useState<Activity | null>(null);

  const sessionRef = useRef<DrawerSession>(newDrawerSession());

  // ドロワーが開いたとき初期値をセット
  useEffect(() => {
    if (!open || !daily) return;
    sessionRef.current = newDrawerSession();
    setStartInput(toTimeInput(daily.startedAt));
    setEndInput(daily.endedAt ? toTimeInput(daily.endedAt) : "");
    setBody(daily.body ?? "");
    setEndEditing(false);
    // 日付 state の初期化（新規⑪d）
    setStartDateInput(localYmd(daily.startedAt));
    setEndDateInput(daily.endedAt ? localYmd(daily.endedAt) : "");
    // 開始時刻＝睡眠の起床時刻（endedAt）が一致する睡眠を探す（新規①）
    const linked = sleepActivities.find((s) => s.endedAt !== null && s.endedAt === daily.startedAt) ?? null;
    setLinkedSleep(linked);
  }, [open, daily?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null;

  // 隣接デイリー（前/次）と境界セレクタの状態
  const { prev, next } = daily
    ? findAdjacentDailies(daily, allDailies)
    : { prev: null, next: null };

  // 開始: 前デイリーに終了境界があれば「共有(連動)/＋新規追加」を選べる。
  const startSelectable = !!prev && !!prev.endSeparatorId;
  const startShared =
    startSelectable && daily?.startSeparatorId === prev!.endSeparatorId;

  // 終了: 次デイリーがあれば「次の開始と共有(連動)/＋新規追加」を選べる。
  const endSelectable = !!next;
  const endHasSep = !!daily?.endSeparatorId;
  const endShared = endSelectable && endHasSep && daily?.endSeparatorId === next!.startSeparatorId;
  const isOngoing = !daily?.endedAt && !endHasSep;
  // 終了の入力欄を表示するか（完了済み or 進行中で入力モードに切替済み）
  const showEndInput = !isOngoing || endEditing;

  function handleDone(): void {
    setOpen(false);
    onDone?.();
  }

  async function handleClose(): Promise<void> {
    await rollbackSession(sessionRef.current);
    setOpen(false);
    onClose?.();
  }

  async function handleBodyChange(value: string): Promise<void> {
    setBody(value);
    if (daily?.id) {
      await updateDailyTracked(daily.id as DailyId, { body: value }, sessionRef.current);
    }
  }

  async function handleStartChange(hhmm: string): Promise<void> {
    setStartInput(hhmm);
    if (!daily?.startSeparatorId || !hhmm) return;
    // 日付欄（startDateInput）を使って combineLocalDateTime で更新する（新規⑪d）
    const newAt = combineLocalDateTime(startDateInput || localYmd(daily.startedAt), hhmm);
    await updateSeparatorTracked(
      daily.startSeparatorId as SeparatorId,
      newAt,
      sessionRef.current,
    );
  }

  /** 開始の日付欄を変更したとき境界の日付を更新する（新規⑪d）。 */
  async function handleStartDateChange(ymd: string): Promise<void> {
    setStartDateInput(ymd);
    if (!daily?.startSeparatorId || !ymd) return;
    const newAt = combineLocalDateTime(ymd, startInput || "00:00");
    await updateSeparatorTracked(
      daily.startSeparatorId as SeparatorId,
      newAt,
      sessionRef.current,
    );
  }

  async function handleEndChange(hhmm: string): Promise<void> {
    setEndInput(hhmm);
    if (!daily || !hhmm) return;
    if (daily.endSeparatorId) {
      // 既存の終了境界: endDateInput（日付欄）＋ hhmm で更新する（新規⑪d）。
      const base = endDateInput || localYmd(daily.endedAt ?? daily.startedAt);
      const newAt = combineLocalDateTime(base, hhmm);
      await updateSeparatorTracked(
        daily.endSeparatorId as SeparatorId,
        newAt,
        sessionRef.current,
      );
    } else {
      // 進行中デイリー: endDateInput が指定されていればその日付を使う。
      // 未指定なら従来の「開始日基準＋終了が開始以前なら翌日扱い(+24h)」フォールバック（新規⑪d）。
      let newAt: string;
      if (endDateInput) {
        newAt = combineLocalDateTime(endDateInput, hhmm);
      } else {
        newAt = applyTimeToIso(daily.startedAt, hhmm);
        if (Date.parse(newAt) <= Date.parse(daily.startedAt)) {
          newAt = new Date(Date.parse(newAt) + 24 * 3600 * 1000).toISOString();
        }
      }
      const sepId = await createSeparatorTracked(newAt, sessionRef.current);
      await updateDailySeparatorRefTracked(
        daily.id as DailyId,
        { endSeparatorId: sepId },
        sessionRef.current,
      );
    }
  }

  /** 終了の日付欄を変更したとき境界の日付を更新する（新規⑪d）。 */
  async function handleEndDateChange(ymd: string): Promise<void> {
    setEndDateInput(ymd);
    if (!daily || !ymd) return;
    if (daily.endSeparatorId) {
      const newAt = combineLocalDateTime(ymd, endInput || "00:00");
      await updateSeparatorTracked(
        daily.endSeparatorId as SeparatorId,
        newAt,
        sessionRef.current,
      );
    }
  }

  /** 開始境界セレクタの切替: shared=前デイリーの終了と共有（連動）, own=＋新規追加（detach・gap）。 */
  async function handleStartBoundaryChange(value: string): Promise<void> {
    if (!daily || !prev?.endSeparatorId) return;
    if (value === "shared") {
      await updateDailySeparatorRefTracked(
        daily.id as DailyId,
        { startSeparatorId: prev.endSeparatorId as SeparatorId },
        sessionRef.current,
      );
      setStartInput(toTimeInput(prev.endedAt ?? daily.startedAt));
    } else {
      // detach: 現在の開始時刻で独自境界を新規作成（隣接は変わらず gap）
      const sepId = await createSeparatorTracked(daily.startedAt, sessionRef.current);
      await updateDailySeparatorRefTracked(
        daily.id as DailyId,
        { startSeparatorId: sepId },
        sessionRef.current,
      );
    }
  }

  /** 終了境界セレクタの切替: shared=次デイリーの開始と共有（連動）, own=＋新規追加（detach・gap）。 */
  async function handleEndBoundaryChange(value: string): Promise<void> {
    if (!daily || !next) return;
    if (value === "shared") {
      await updateDailySeparatorRefTracked(
        daily.id as DailyId,
        { endSeparatorId: next.startSeparatorId as SeparatorId },
        sessionRef.current,
      );
      setEndInput(toTimeInput(next.startedAt));
      setEndEditing(true);
    } else if (value === "own") {
      // detach: 現在の終了時刻（無ければ次デイリー開始時刻）で独自境界を新規作成
      const base = daily.endedAt ?? next.startedAt;
      const sepId = await createSeparatorTracked(base, sessionRef.current);
      await updateDailySeparatorRefTracked(
        daily.id as DailyId,
        { endSeparatorId: sepId },
        sessionRef.current,
      );
      setEndInput(toTimeInput(base));
      setEndEditing(true);
    }
  }

  const dateStr = daily?.date ?? daily?.displayStartDate ?? "";
  const weekdayLabel = dateStr ? WEEKDAY_JP[weekdayIndex(dateStr)] : "";
  const endSelectValue = endShared ? "shared" : endHasSep ? "own" : "unset";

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

        {/* 大見出し: 日付・曜日 */}
        {dateStr && (
          <h2
            style={{
              margin: "0 0 20px",
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: "-0.02em",
            }}
          >
            {dateStr}（{weekdayLabel}）
          </h2>
        )}

        {/* 開始時刻（日付欄＋時刻欄・新規⑪d）*/}
        <section style={{ marginBottom: 16 }}>
          <div style={sectionLabelStyle}>開始時刻</div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            {startSelectable && (
              <select
                aria-label="開始境界の選択"
                value={startShared ? "shared" : "own"}
                onChange={(e) => void handleStartBoundaryChange(e.target.value)}
                style={selectStyle}
              >
                <option value="shared">前のデイリーの終了</option>
                <option value="own">＋新規追加</option>
              </select>
            )}
            {/* 日付欄（新規⑪d）*/}
            <input
              type="date"
              aria-label="開始 日付"
              value={startDateInput}
              onChange={(e) => void handleStartDateChange(e.target.value)}
              style={dateInputStyle}
            />
            <input
              type="time"
              aria-label="開始時刻"
              value={startInput}
              onChange={(e) => void handleStartChange(e.target.value)}
              style={timeInputStyle}
            />
            {/* 睡眠リンク🔗: 開始時刻が睡眠の起床時刻（endedAt）と一致するとき表示。
                開始時刻を変更して一致しなくなると薄く表示する（新規①）。 */}
            {linkedSleep && linkedSleep.endedAt && (
              <span
                aria-label="睡眠リンク"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  fontSize: 13,
                  color: "var(--text-secondary, #666)",
                  opacity: startInput === toTimeInput(linkedSleep.endedAt) ? 1 : 0.35,
                  transition: "opacity 0.15s ease",
                  flexWrap: "wrap",
                }}
              >
                <span aria-hidden="true">🔗</span>
                <span>{linkedSleep.title}</span>
                {/* 就寝・起床時刻を併記する（新規⑦）。 */}
                <span style={{ fontSize: 12, color: "var(--text-tertiary, #aaa)" }}>
                  （就寝{" "}
                  <span aria-label="就寝時刻">{formatTime(linkedSleep.startedAt)}</span>
                  {" → "}起床{" "}
                  <span aria-label="起床時刻">{formatTime(linkedSleep.endedAt)}</span>
                  ）
                </span>
              </span>
            )}
          </div>
        </section>

        {/* 終了時刻 */}
        <section style={{ marginBottom: 24 }}>
          <div style={sectionLabelStyle}>終了時刻</div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            {endSelectable && (
              <select
                aria-label="終了境界の選択"
                value={endSelectValue}
                onChange={(e) => void handleEndBoundaryChange(e.target.value)}
                style={selectStyle}
              >
                {!endHasSep && (
                  <option value="unset" disabled>
                    未設定
                  </option>
                )}
                <option value="shared">次のデイリーの開始</option>
                <option value="own">＋新規追加</option>
              </select>
            )}
            {showEndInput ? (
              <>
                {/* 終了の日付欄（showEndInput のときのみ表示・新規⑪d）*/}
                <input
                  type="date"
                  aria-label="終了 日付"
                  value={endDateInput}
                  onChange={(e) => void handleEndDateChange(e.target.value)}
                  style={dateInputStyle}
                />
                <input
                  type="time"
                  aria-label="終了時刻"
                  value={endInput}
                  onChange={(e) => void handleEndChange(e.target.value)}
                  style={timeInputStyle}
                />
              </>
            ) : (
              <button
                type="button"
                aria-label="終了時刻（進行中）"
                onClick={() => setEndEditing(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "8px 10px",
                  borderRadius: 8,
                  border: "2px dashed #ddd",
                  background: "transparent",
                  color: "#aaa",
                  fontSize: 16,
                  letterSpacing: "0.1em",
                  minWidth: 80,
                  cursor: "pointer",
                }}
              >
                ‥‥
              </button>
            )}
          </div>
        </section>

        {/* 日記セクション */}
        <section style={{ marginBottom: 20 }}>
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
            aria-label="日記"
            value={body}
            onChange={(e) => void handleBodyChange(e.target.value)}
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

        {/* キャンセルボタン */}
        <button
          type="button"
          onClick={() => void handleClose()}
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
