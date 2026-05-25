import type { IconName } from "@/components/icons/Icon";

/**
 * Activity "kind" is a presentation classification used by the timeline.
 * It is independent of the per-user ActivityType taxonomy: we derive a kind
 * from an ActivityType (or fall back to "rest") so that the UI can pick a
 * consistent color, icon, and label even when the user has custom types.
 */
export type Kind =
  | "meal" | "morning" | "lunch" | "dinner"
  | "move" | "pay" | "sight" | "routine"
  | "task" | "onsen" | "sleep" | "rest";

export interface KindStyle {
  label: string;
  /** CSS color token, suitable for foreground / bar background */
  color: string;
  /** Soft pastel token, suitable for pill backgrounds */
  soft: string;
  icon: IconName;
}

export const KIND_STYLES: Record<Kind, KindStyle> = {
  meal:    { label: "食事",     color: "var(--kind-meal)",    soft: "var(--kind-meal-soft)",    icon: "bowl" },
  morning: { label: "朝食",     color: "var(--kind-meal)",    soft: "var(--kind-meal-soft)",    icon: "bowl" },
  lunch:   { label: "昼食",     color: "var(--kind-meal)",    soft: "var(--kind-meal-soft)",    icon: "bowl" },
  dinner:  { label: "夕食",     color: "var(--kind-meal)",    soft: "var(--kind-meal-soft)",    icon: "bowl" },
  move:    { label: "移動",     color: "var(--kind-move)",    soft: "var(--kind-move-soft)",    icon: "train" },
  pay:     { label: "支払い",   color: "var(--kind-pay)",     soft: "var(--kind-pay-soft)",     icon: "yen" },
  sight:   { label: "観光",     color: "var(--kind-sight)",   soft: "var(--kind-sight-soft)",   icon: "sun" },
  routine: { label: "ルーティン", color: "var(--kind-routine)", soft: "var(--kind-routine-soft)", icon: "home" },
  task:    { label: "課題",     color: "var(--kind-task)",    soft: "var(--kind-task-soft)",    icon: "edit" },
  onsen:   { label: "温泉",     color: "var(--kind-onsen)",   soft: "var(--kind-onsen-soft)",   icon: "bath" },
  sleep:   { label: "睡眠",     color: "var(--kind-sleep)",   soft: "var(--kind-sleep-soft)",   icon: "moon" },
  rest:    { label: "休憩",     color: "var(--kind-rest)",    soft: "var(--kind-rest-soft)",    icon: "cloud" },
};

/**
 * Infer a presentation kind from an ActivityType name. The user-defined
 * taxonomy can be anything, so we use a simple keyword match and fall back
 * to "rest". The DB-level ActivityType still owns the canonical color/icon
 * for advanced cases; this is just the prototype-style classification.
 */
export function inferKind(typeName: string | null | undefined): Kind {
  if (!typeName) return "rest";
  const n = typeName;
  if (/朝食|breakfast/i.test(n)) return "morning";
  if (/昼食|lunch/i.test(n)) return "lunch";
  if (/夕食|dinner/i.test(n)) return "dinner";
  if (/食/i.test(n)) return "meal";
  if (/移動|move|trip/i.test(n)) return "move";
  if (/支払|payment|pay/i.test(n)) return "pay";
  if (/観光|sight|tour/i.test(n)) return "sight";
  if (/ルーティ|routine/i.test(n)) return "routine";
  if (/課題|task|宿題/i.test(n)) return "task";
  if (/温泉|onsen|bath/i.test(n)) return "onsen";
  if (/睡眠|sleep|就寝/i.test(n)) return "sleep";
  return "rest";
}
