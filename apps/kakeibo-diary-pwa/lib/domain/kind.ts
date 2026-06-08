import type { IconName } from "@/components/icons/Icon";

/**
 * アクティビティの "kind" はタイムラインで使用する表示分類。
 * ユーザー定義の ActivityType 体系とは独立しており、ActivityType から kind を導出する
 *（一致しない場合は "rest" にフォールバック）ことで、カスタムタイプがあっても
 * UI が統一された色・アイコン・ラベルを選択できるようにしている。
 * "none" は種類が未指定の場合に使用する。バッジを表示せず、kind バーはグレーとなる。
 */
export type Kind =
  | "meal" | "morning" | "lunch" | "dinner" | "eatout" | "cook"
  | "move" | "transit" | "pay" | "sight" | "sightsee" | "shopping"
  | "routine" | "task" | "study" | "onsen" | "bath" | "walk"
  | "sleep" | "rest" | "lodging"
  | "none";

export interface KindStyle {
  label: string;
  /** CSS カラートークン。前景色・バー背景に使用。 */
  color: string;
  /** ソフトパステルトークン。バッジ背景に使用。 */
  soft: string;
  /** バッジのテキストカラー。 */
  textColor: string;
  icon: IconName;
}

export const KIND_STYLES: Record<Kind, KindStyle> = {
  // 食事系
  meal:     { label: "食事",       color: "var(--kind-lunch)",     soft: "var(--kind-lunch-soft)",     textColor: "var(--kind-lunch-text)",     icon: "bowl" },
  morning:  { label: "朝食",       color: "var(--kind-breakfast)", soft: "var(--kind-breakfast-soft)", textColor: "var(--kind-breakfast-text)", icon: "bowl" },
  lunch:    { label: "昼食",       color: "var(--kind-lunch)",     soft: "var(--kind-lunch-soft)",     textColor: "var(--kind-lunch-text)",     icon: "bowl" },
  dinner:   { label: "夕食",       color: "var(--kind-dinner)",    soft: "var(--kind-dinner-soft)",    textColor: "var(--kind-dinner-text)",    icon: "bowl" },
  eatout:   { label: "外食",       color: "var(--kind-eatout)",    soft: "var(--kind-eatout-soft)",    textColor: "var(--kind-eatout-text)",    icon: "bowl" },
  cook:     { label: "自炊",       color: "var(--kind-cook)",      soft: "var(--kind-cook-soft)",      textColor: "var(--kind-cook-text)",      icon: "home" },
  // 移動系
  move:     { label: "移動",       color: "var(--kind-transit)",   soft: "var(--kind-transit-soft)",   textColor: "var(--kind-transit-text)",   icon: "train" },
  transit:  { label: "移動",       color: "var(--kind-transit)",   soft: "var(--kind-transit-soft)",   textColor: "var(--kind-transit-text)",   icon: "train" },
  // 支払い
  pay:      { label: "支払い",     color: "var(--kind-pay)",       soft: "var(--kind-pay-soft)",       textColor: "var(--kind-pay-text)",       icon: "yen" },
  // 観光・外出
  sight:    { label: "観光",       color: "var(--kind-sightsee)",  soft: "var(--kind-sightsee-soft)",  textColor: "var(--kind-sightsee-text)",  icon: "sun" },
  sightsee: { label: "観光",       color: "var(--kind-sightsee)",  soft: "var(--kind-sightsee-soft)",  textColor: "var(--kind-sightsee-text)",  icon: "sun" },
  shopping: { label: "買い物",     color: "var(--kind-shopping)",  soft: "var(--kind-shopping-soft)",  textColor: "var(--kind-shopping-text)",  icon: "tag" },
  walk:     { label: "散歩",       color: "var(--kind-walk)",      soft: "var(--kind-walk-soft)",      textColor: "var(--kind-walk-text)",      icon: "sun" },
  // ルーティン・勉強
  routine:  { label: "ルーティン", color: "var(--kind-routine)",   soft: "var(--kind-routine-soft)",   textColor: "var(--kind-routine-text)",   icon: "home" },
  task:     { label: "課題",       color: "var(--kind-study)",     soft: "var(--kind-study-soft)",     textColor: "var(--kind-study-text)",     icon: "edit" },
  study:    { label: "課題",       color: "var(--kind-study)",     soft: "var(--kind-study-soft)",     textColor: "var(--kind-study-text)",     icon: "edit" },
  // 入浴・休憩
  onsen:    { label: "温泉",       color: "var(--kind-bath)",      soft: "var(--kind-bath-soft)",      textColor: "var(--kind-bath-text)",      icon: "bath" },
  bath:     { label: "入浴",       color: "var(--kind-bath)",      soft: "var(--kind-bath-soft)",      textColor: "var(--kind-bath-text)",      icon: "bath" },
  rest:     { label: "休憩",       color: "var(--kind-rest)",      soft: "var(--kind-rest-soft)",      textColor: "var(--kind-rest-text)",      icon: "cloud" },
  // その他
  sleep:    { label: "睡眠",       color: "var(--kind-event-sleep)", soft: "var(--kind-event-sleep-soft)", textColor: "#fff",                   icon: "moon" },
  lodging:  { label: "滞在",       color: "var(--kind-lodging)",   soft: "var(--kind-lodging-soft)",   textColor: "var(--kind-lodging-text)",   icon: "home" },
  // 種類未指定。バッジを表示せず、kind バーはグレーとなる（バグ⑦対応）。
  none:     { label: "無し",       color: "var(--kind-default)",   soft: "var(--kind-default-soft)",   textColor: "var(--kind-default-text)",   icon: "cloud" },
};

/**
 * ActivityType 名から表示用 kind を推定する。ユーザー定義の体系は任意のため、
 * シンプルなキーワードマッチを行い、一致しない場合は "rest" にフォールバックする。
 * DB の ActivityType が正式な色・アイコンを保持する（高度なケース向け）。
 * これはプロトタイプ風の簡易分類である。
 */
export function inferKind(typeName: string | null | undefined): Kind {
  if (!typeName) return "none";
  const n = typeName;
  if (/朝食|breakfast/i.test(n)) return "morning";
  if (/昼食|lunch/i.test(n)) return "lunch";
  if (/夕食|dinner/i.test(n)) return "dinner";
  if (/外食|eatout/i.test(n)) return "eatout";
  if (/自炊|cook/i.test(n)) return "cook";
  if (/食/i.test(n)) return "meal";
  if (/散歩|walk/i.test(n)) return "walk";
  if (/買い物|shopping/i.test(n)) return "shopping";
  if (/移動|move|trip|transit/i.test(n)) return "transit";
  if (/支払|payment|pay/i.test(n)) return "pay";
  if (/観光|sight|tour/i.test(n)) return "sightsee";
  if (/ルーティ|routine/i.test(n)) return "routine";
  if (/勉強|授業|課題|task|study/i.test(n)) return "study";
  if (/温泉|onsen/i.test(n)) return "onsen";
  if (/入浴|bath/i.test(n)) return "bath";
  if (/睡眠|sleep|就寝/i.test(n)) return "sleep";
  if (/宿泊|lodging|hotel/i.test(n)) return "lodging";
  return "rest";
}
