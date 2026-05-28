import type React from "react";

/** 30時間制の1日合計分数（0:00 〜 30:00）。 */
const FULL_MINS = 30 * 60;

/** ISO 日時文字列を「その日の分数（0〜1800）」に変換する。 */
function toMins(iso: string): number {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
}

/** 分数を "HH:MM" 形式にフォーマットする。 */
function formatTime(mins: number): string {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** 分数を "X時間Y分" 形式にフォーマットする。 */
function formatDuration(mins: number): string {
  if (mins <= 0) return "0分";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}分`;
  if (m === 0) return `${h}時間`;
  return `${h}時間${m}分`;
}

interface TimeBarProps {
  /** アクティビティ開始時刻（ISO 日時文字列）。 */
  startedAt: string;
  /** アクティビティ終了時刻（ISO 日時文字列）。null の場合は進行中。 */
  endedAt: string | null;
}

/** 30時間制の目盛りマーク（時間, ラベル）。 */
const TICKS: readonly { mins: number; label: string }[] = [
  { mins: 0,         label: "0h"  },
  { mins: 6 * 60,    label: "6h"  },
  { mins: 12 * 60,   label: "12h" },
  { mins: 18 * 60,   label: "18h" },
  { mins: 24 * 60,   label: "24h" },
] as const;

/**
 * アクティビティが1日（0〜30時間）のどの位置にあるかを横バーで可視化するコンポーネント。
 */
export function TimeBar({ startedAt, endedAt }: TimeBarProps): React.ReactElement {
  const startMins = toMins(startedAt);
  const endMins = endedAt !== null ? toMins(endedAt) : null;

  const startPct = Math.min((startMins / FULL_MINS) * 100, 100);
  const widthPct =
    endMins !== null
      ? Math.max(Math.min(((endMins - startMins) / FULL_MINS) * 100, 100 - startPct), 0.5)
      : Math.max(Math.min(((Date.now() - new Date(startedAt).getTime()) / (FULL_MINS * 60 * 1000)) * 100, 100 - startPct), 0.5);

  const durationMins = endMins !== null ? endMins - startMins : null;

  const timeLabel =
    endedAt !== null
      ? `${formatTime(startMins)} → ${formatTime(endMins ?? startMins)}`
      : `${formatTime(startMins)} → 進行中`;

  return (
    <div className="flex flex-col gap-1.5">
      {/* ラベル行 */}
      <div className="flex justify-between items-center text-xs text-text-secondary">
        <span className="font-medium">{timeLabel}</span>
        {durationMins !== null && durationMins > 0 && (
          <span className="text-text-tertiary">
            {formatDuration(durationMins)}
          </span>
        )}
        {endedAt === null && (
          <span className="text-xs font-semibold tracking-[.08em] text-accent-600 bg-accent-100 py-px px-1.5 rounded">
            進行中
          </span>
        )}
      </div>

      {/* バー */}
      <div className="relative h-2 rounded-full bg-surface-sunken overflow-visible">
        {/* グラデーション塗り */}
        <div
          className="absolute top-0 h-full rounded-full"
          style={{
            left: `${startPct}%`,
            width: `${widthPct}%`,
            background: "linear-gradient(90deg, var(--accent-400), var(--accent-500))",
            boxShadow: "0 1px 4px rgba(46,143,203,0.3)",
          }}
        />

        {/* 目盛りマーク */}
        {TICKS.map(({ mins, label }) => {
          const pct = (mins / FULL_MINS) * 100;
          return (
            <div
              key={label}
              className="absolute w-0.5 h-3.5 rounded-sm bg-border-strong pointer-events-none"
              style={{
                top: "50%",
                left: `${pct}%`,
                transform: "translate(-50%, -50%)",
              }}
            />
          );
        })}
      </div>

      {/* 目盛りラベル行 */}
      <div className="relative h-3.5 text-[9px] text-text-tertiary">
        {TICKS.map(({ mins, label }) => {
          const pct = (mins / FULL_MINS) * 100;
          return (
            <span
              key={label}
              className="absolute leading-none select-none"
              style={{
                left: `${pct}%`,
                transform: "translateX(-50%)",
              }}
            >
              {label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
