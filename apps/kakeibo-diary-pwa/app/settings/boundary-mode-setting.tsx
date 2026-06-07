"use client";

import { useState, useEffect } from "react";
import type React from "react";
import {
  readBoundaryMode,
  readFixedBoundaryTime,
  writeBoundaryMode,
  writeFixedBoundaryTime,
  type DailyBoundaryMode,
} from "@/lib/settings";

/**
 * デイリー境界モード設定 UI。
 * ①固定時刻 / ②睡眠起床 を排他選択し、①選択時は固定時刻を入力できる。
 */
export function BoundaryModeSetting(): React.ReactElement {
  const [mode, setMode] = useState<DailyBoundaryMode>("wake");
  const [fixedTime, setFixedTime] = useState("06:00");
  const [timeError, setTimeError] = useState<string | null>(null);

  useEffect(() => {
    setMode(readBoundaryMode());
    setFixedTime(readFixedBoundaryTime());
  }, []);

  function handleModeChange(next: DailyBoundaryMode): void {
    setMode(next);
    writeBoundaryMode(next);
    setTimeError(null);
  }

  function handleTimeChange(e: React.ChangeEvent<HTMLInputElement>): void {
    const val = e.target.value;
    setFixedTime(val);
    try {
      writeFixedBoundaryTime(val);
      setTimeError(null);
    } catch {
      setTimeError("HH:mm 形式で入力してください");
    }
  }

  return (
    <div className="px-4 py-4 space-y-3">
      <h2 className="text-sm font-semibold text-text-secondary tracking-wide uppercase">
        デイリー境界モード
      </h2>

      <div className="space-y-2">
        <ModeOption
          label="②睡眠起床（既定）"
          description="起床時刻でデイリーの開始境界を設定。睡眠との時刻連動あり。"
          checked={mode === "wake"}
          onChange={() => handleModeChange("wake")}
        />

        <ModeOption
          label="①固定時刻"
          description="設定した固定時刻でデイリーを開始。睡眠連動なし。"
          checked={mode === "fixed"}
          onChange={() => handleModeChange("fixed")}
        />
      </div>

      {mode === "fixed" && (
        <div className="mt-2 pl-1">
          <label className="block text-xs text-text-secondary mb-1" htmlFor="fixed-boundary-time">
            固定時刻（HH:mm）
          </label>
          <input
            id="fixed-boundary-time"
            type="time"
            value={fixedTime}
            onChange={handleTimeChange}
            className="rounded-md border border-border bg-surface px-3 py-2 text-sm w-28"
          />
          {timeError && (
            <p className="mt-1 text-xs text-red-500">{timeError}</p>
          )}
        </div>
      )}
    </div>
  );
}

// ── サブコンポーネント ─────────────────────────────────────────────

interface ModeOptionProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}

/** 排他選択の1オプション行。 */
function ModeOption({ label, description, checked, onChange }: ModeOptionProps): React.ReactElement {
  return (
    <label className="flex items-start gap-3 rounded-md border border-border bg-surface px-3 py-3 cursor-pointer">
      <input
        type="radio"
        checked={checked}
        onChange={onChange}
        className="mt-0.5 shrink-0"
      />
      <div>
        <div className="text-sm font-medium text-text-primary">{label}</div>
        <div className="text-xs text-text-secondary mt-0.5">{description}</div>
      </div>
    </label>
  );
}
