"use client";

import type React from "react";
import { EventMarker } from "./event-marker";

/** TimelineEvent コンポーネントのプロパティ。 */
export interface TimelineEventProps {
  /** "wake"（起床）または "sleep"（就寝）。 */
  kind: "wake" | "sleep";
  /** 表示ラベル（例: "起床", "就寝"）。EventMarker 側で固定されるため無視される。 */
  label?: string;
  /** フォーマット済みの時刻文字列（例: "06:50"）。 */
  time: string;
}

/**
 * app/page.tsx から使用されるタイムラインイベントコンポーネント。
 * EventMarker のラッパー。
 */
export function TimelineEvent({ kind, time }: TimelineEventProps): React.ReactElement {
  return <EventMarker kind={kind} time={time} />;
}
