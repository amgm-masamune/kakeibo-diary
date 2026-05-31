"use client";

import type React from "react";
import type { ActivityPreset } from "@/lib/domain/types";

/** PresetStrip のプロパティ。 */
export interface PresetStripProps {
  presets: ActivityPreset[];
  onPresetTap: (preset: ActivityPreset) => void;
}

/**
 * プリセットを横スワイプできる帯として表示するコンポーネント。
 */
export function PresetStrip({ presets, onPresetTap }: PresetStripProps): React.ReactElement {
  return (
    <div
      style={{
        display: "flex",
        gap: 8,
        overflowX: "auto",
        scrollSnapType: "x mandatory",
        WebkitOverflowScrolling: "touch",
        paddingBottom: 4,
        scrollbarWidth: "none",
      }}
    >
      {presets.map((preset) => (
        <button
          key={preset.id}
          type="button"
          aria-label={`プリセット-${preset.name}`}
          onClick={() => onPresetTap(preset)}
          style={{
            flexShrink: 0,
            scrollSnapAlign: "start",
            padding: "7px 14px",
            borderRadius: 20,
            border: "1.5px solid var(--border, #e5e7eb)",
            background: "white",
            color: "var(--text-primary, #111)",
            fontSize: 13,
            fontWeight: 500,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          {preset.name}
        </button>
      ))}
    </div>
  );
}
