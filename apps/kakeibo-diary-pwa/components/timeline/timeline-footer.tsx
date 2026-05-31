"use client";

import type React from "react";
import { PresetStrip } from "./preset-strip";
import type { ActivityPreset } from "@/lib/domain/types";

/** TimelineFooter のプロパティ。 */
export interface TimelineFooterProps {
  presets: ActivityPreset[];
  sleepTypeId: string | null;
  onPresetTap: (preset: ActivityPreset) => void;
  onAddPreset: () => void;
  onEndDay: () => void;
}

/**
 * タイムライン最下部に表示するフッターエリア。
 * プリセット帯・プリセット追加・1日を終える（就寝）ボタンを含む。
 */
export function TimelineFooter({
  presets,
  onPresetTap,
  onAddPreset,
  onEndDay,
}: TimelineFooterProps): React.ReactElement {
  return (
    <div
      style={{
        marginTop: 16,
        padding: "16px 14px 8px",
        borderTop: "1px solid var(--border, #e5e7eb)",
      }}
    >
      {/* よく使うラベル */}
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: "var(--text-tertiary, #aaa)",
          letterSpacing: "0.08em",
          marginBottom: 10,
        }}
      >
        よく使う
      </div>

      {/* プリセット帯 */}
      <PresetStrip presets={presets} onPresetTap={onPresetTap} />

      {/* ボタン行 */}
      <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
        <button
          type="button"
          aria-label="プリセット追加"
          onClick={onAddPreset}
          style={{
            flex: 1,
            padding: "10px 12px",
            borderRadius: 10,
            border: "1.5px dashed var(--border, #e5e7eb)",
            background: "transparent",
            color: "var(--text-secondary, #666)",
            fontSize: 13,
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          プリセット追加
        </button>

        <button
          type="button"
          aria-label="1日を終える（就寝）"
          onClick={onEndDay}
          style={{
            flex: 2,
            padding: "10px 12px",
            borderRadius: 10,
            border: "none",
            background: "var(--kind-event-sleep, #7AA0C0)",
            color: "white",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          1日を終える（就寝）
        </button>
      </div>
    </div>
  );
}
