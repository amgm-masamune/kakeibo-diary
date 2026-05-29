import type React from "react";
import { KindIcon } from "@/components/icons/Icon";

/** EventMarker コンポーネントのプロパティ。 */
export interface EventMarkerProps {
  /** "wake"（起床）または "sleep"（就寝）。 */
  kind: "wake" | "sleep";
  /** フォーマット済みの時刻文字列（例: "06:50"）。 */
  time: string;
  /** タップ時のコールバック。指定するとクリック可能になる。 */
  onOpen?: () => void;
}

/**
 * タイムライン上の起床・就寝イベントを水平ルール付きで表示するマーカー。
 * kind に応じて色トークンとラベルを切り替える。onOpen を渡すとクリック可能になる。
 */
export function EventMarker({ kind, time, onOpen }: EventMarkerProps): React.ReactElement {
  const isWake = kind === "wake";
  const color = isWake ? "var(--kind-event-wake)" : "var(--kind-event-sleep)";
  const soft = isWake ? "var(--kind-event-wake-soft)" : "var(--kind-event-sleep-soft)";
  const label = isWake ? "起床" : "就寝";

  return (
    <div
      className="flex items-center gap-2.5 py-2.5 bg-bg"
      onClick={onOpen}
      style={onOpen ? { cursor: "pointer" } : undefined}
    >
      {/* アイコンバッジ */}
      <span
        className="w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0"
        style={{ background: soft, color }}
      >
        <KindIcon kindId={kind} size={14} />
      </span>

      {/* 時刻 */}
      <span
        className="font-mono text-xs font-medium"
        style={{ color }}
      >
        {time}
      </span>

      {/* ラベル */}
      <span
        className="font-medium tracking-wider"
        style={{ fontSize: 12.5, color, letterSpacing: ".04em" }}
      >
        {label}
      </span>

      {/* 破線区切り */}
      <span
        className="flex-1 opacity-40"
        style={{ borderTop: `1px dashed ${color}` }}
      />
    </div>
  );
}
