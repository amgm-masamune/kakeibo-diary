import type React from "react";

/**
 * アプリ全体で使用する SVG アイコンセット。
 * viewBox="0 0 24 24"、stroke="currentColor"、strokeWidth={1.75}、fill="none" を共通とする。
 */

export type IconName =
  // Kind icons (maps to KindIcon)
  | "wake"
  | "sleep"
  | "breakfast"
  | "lunch"
  | "dinner"
  | "eatout"
  | "cook"
  | "routine"
  | "transit"
  | "shopping"
  | "sightsee"
  | "study"
  | "bath"
  | "walk"
  | "rest"
  | "lodging"
  | "pay"
  // Project icons
  | "home"
  | "torii"
  | "sparkle"
  | "cap"
  // Action icons
  | "plus"
  | "chev-down"
  | "chev-left"
  | "chev-right"
  | "close"
  | "check"
  | "edit"
  | "add-next"
  | "add-child"
  | "arrow-up"
  | "arrow-down"
  | "indent-r"
  | "indent-l"
  | "more"
  | "note"
  | "calendar"
  | "tag"
  | "folder"
  | "yen"
  | "stack"
  | "cog"
  | "list"
  // Legacy compatibility
  | "bowl"
  | "train"
  | "sun"
  | "cloud"
  | "moon";

interface IconProps {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

const COMMON_ATTRS = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function SvgWrapper({
  size = 20,
  className,
  style,
  children,
}: IconProps & { children: React.ReactNode }): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      {...COMMON_ATTRS}
      className={className}
      style={style}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

// ── Kind icons ────────────────────────────────────────────────

export function IconWake(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <circle cx="12" cy="13" r="4" />
      <path d="M12 4v2M12 20v0M4 13h2M18 13h2M6 7l1.5 1.5M16.5 8.5L18 7" />
      <path d="M3 19h18" />
    </SvgWrapper>
  );
}

export function IconSleep(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M21 13.5A8.5 8.5 0 1 1 10.5 3a7 7 0 0 0 10.5 10.5z" />
    </SvgWrapper>
  );
}

export function IconBreakfast(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M4 15h13a1 1 0 0 0 1-1v-2H4v3z" />
      <path d="M18 13h2a2 2 0 0 1 0 4h-2" />
      <path d="M4 15c0 2.5 2 4 4 4h5c2 0 4-1.5 4-4" />
      <path d="M7 6c0 1.5 1 2 1 3M11 6c0 1.5 1 2 1 3" />
    </SvgWrapper>
  );
}

export function IconLunch(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M4 12c0-4 3.5-7 8-7s8 3 8 7" />
      <path d="M3 12h18" />
      <path d="M5 16h14M6 19h12" />
    </SvgWrapper>
  );
}

export function IconDinner(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M4 13c0-3 3-6 8-6s8 3 8 6" />
      <path d="M3 13h18l-1.5 4a3 3 0 0 1-3 2h-9a3 3 0 0 1-3-2L3 13z" />
      <path d="M9 7l1-2M14 7l1-2" />
    </SvgWrapper>
  );
}

export function IconEatout(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M5 4v8a2 2 0 0 0 2 2h0v6" />
      <path d="M9 4v6" />
      <path d="M5 4v6" />
      <path d="M17 4c-2 0-3 1.5-3 4v5h2v7h2V4z" />
    </SvgWrapper>
  );
}

export function IconCook(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M6 8h12a4 4 0 0 1 4 4v0a2 2 0 0 1-2 2h-1l-1 6H6l-1-6H4a2 2 0 0 1-2-2v0a4 4 0 0 1 4-4z" />
      <path d="M9 5c0 2 0 2 1 3M13 5c0 2 0 2 1 3" />
    </SvgWrapper>
  );
}

export function IconRoutine(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M21 12a9 9 0 1 1-2.6-6.4" />
      <path d="M21 4v5h-5" />
    </SvgWrapper>
  );
}

export function IconTransit(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M5 5h14v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5z" />
      <path d="M5 11h14M8 16h0M16 16h0" />
      <path d="M9 22l-2-2M15 22l2-2" />
    </SvgWrapper>
  );
}

export function IconShopping(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M5 8h14l-1 12H6L5 8z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </SvgWrapper>
  );
}

export function IconSightsee(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M4 20l5-13 4 8 2-3 5 8z" />
      <circle cx="15" cy="6" r="2" />
    </SvgWrapper>
  );
}

export function IconStudy(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M5 4h11l3 3v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" />
      <path d="M16 4v3h3" />
      <path d="M8 11h8M8 14h8M8 17h5" />
    </SvgWrapper>
  );
}

export function IconBath(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M3 11h18v3a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-3z" />
      <path d="M6 11V6a2 2 0 0 1 2-2h0a2 2 0 0 1 2 2" />
      <path d="M14 5c.5 1 0 1.5 0 2.5s.5 1.5 0 2.5M17 5c.5 1 0 1.5 0 2.5s.5 1.5 0 2.5M11 5c.5 1 0 1.5 0 2.5s.5 1.5 0 2.5" />
    </SvgWrapper>
  );
}

export function IconWalk(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <circle cx="13" cy="5" r="2" />
      <path d="M9 21l3-7-3-2 2-5 4 2 3 3" />
      <path d="M9 12l-3 4" />
    </SvgWrapper>
  );
}

export function IconRest(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <rect x="5" y="9" width="14" height="2" />
      <rect x="5" y="9" width="3" height="9" />
      <rect x="16" y="9" width="3" height="9" />
    </SvgWrapper>
  );
}

export function IconLodging(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M3 11l9-7 9 7" />
      <path d="M5 10v10h14V10" />
      <path d="M10 20v-6h4v6" />
    </SvgWrapper>
  );
}

export function IconPay(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M7 7h10M7 11h10M9 7v10M15 7v10M7 15h10" />
    </SvgWrapper>
  );
}

// ── Project icons ─────────────────────────────────────────────

export function IconHome(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M3 11l9-7 9 7" />
      <path d="M5 10v10h14V10" />
    </SvgWrapper>
  );
}

export function IconTorii(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M3 6c3 1 15 1 18 0" />
      <path d="M3 9c3 1 15 1 18 0" />
      <path d="M6 9v12M18 9v12M8 13h8" />
    </SvgWrapper>
  );
}

export function IconSparkle(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" />
    </SvgWrapper>
  );
}

export function IconCap(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M2 10l10-5 10 5-10 5L2 10z" />
      <path d="M6 12v5c0 1 3 3 6 3s6-2 6-3v-5" />
      <path d="M20 11v6" />
    </SvgWrapper>
  );
}

// ── Action icons ──────────────────────────────────────────────

export function IconPlus(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M12 5v14M5 12h14" />
    </SvgWrapper>
  );
}

export function IconChevDown(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <polyline points="6 9 12 15 18 9" />
    </SvgWrapper>
  );
}

export function IconChevLeft(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <polyline points="15 18 9 12 15 6" />
    </SvgWrapper>
  );
}

export function IconChevRight(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <polyline points="9 18 15 12 9 6" />
    </SvgWrapper>
  );
}

export function IconClose(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </SvgWrapper>
  );
}

export function IconCheck(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <polyline points="20 6 9 17 4 12" />
    </SvgWrapper>
  );
}

export function IconEdit(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M4 20h4l10-10-4-4L4 16v4z" />
      <path d="M13.5 6.5l4 4" />
    </SvgWrapper>
  );
}

export function IconAddNext(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M5 6h9M5 12h6M5 18h9" />
      <circle cx="18.5" cy="18" r="3" />
      <path d="M18.5 16.5v3M17 18h3" />
    </SvgWrapper>
  );
}

export function IconAddChild(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M5 5v9a3 3 0 0 0 3 3h6" />
      <circle cx="18.5" cy="18" r="3" />
      <path d="M18.5 16.5v3M17 18h3" />
    </SvgWrapper>
  );
}

export function IconArrowUp(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M12 19V5" />
      <path d="M6 11l6-6 6 6" />
    </SvgWrapper>
  );
}

export function IconArrowDown(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M12 5v14" />
      <path d="M6 13l6 6 6-6" />
    </SvgWrapper>
  );
}

export function IconIndentR(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M4 6h16M8 12h12M12 18h8" />
    </SvgWrapper>
  );
}

export function IconIndentL(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M4 6h16M4 12h12M4 18h8" />
    </SvgWrapper>
  );
}

export function IconMore(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <circle cx="12" cy="6" r="1.2" />
      <circle cx="12" cy="12" r="1.2" />
      <circle cx="12" cy="18" r="1.2" />
    </SvgWrapper>
  );
}

export function IconNote(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M4 4h16v16H4z" />
      <path d="M8 9h8M8 13h8M8 17h5" />
    </SvgWrapper>
  );
}

export function IconCalendar(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 9h18M8 3v4M16 3v4" />
    </SvgWrapper>
  );
}

export function IconTag(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M20 12l-8 8a2 2 0 0 1-2.8 0L3 13.8a2 2 0 0 1 0-2.8L11 3h7a2 2 0 0 1 2 2v7z" />
      <circle cx="16" cy="8" r="1.2" />
    </SvgWrapper>
  );
}

export function IconFolder(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
    </SvgWrapper>
  );
}

export function IconYen(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M6 4l6 9 6-9" />
      <path d="M6 14h12M6 18h12M12 13v7" />
    </SvgWrapper>
  );
}

export function IconStack(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M4 7l8-4 8 4-8 4-8-4z" />
      <path d="M4 12l8 4 8-4" />
      <path d="M4 17l8 4 8-4" />
    </SvgWrapper>
  );
}

export function IconCog(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.36.16.66.42.85.74A1.65 1.65 0 0 0 21 10h.09a2 2 0 1 1 0 4H21a1.65 1.65 0 0 0-1.51 1z" />
    </SvgWrapper>
  );
}

export function IconList(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M4 6h2M4 12h2M4 18h2M9 6h11M9 12h11M9 18h11" />
    </SvgWrapper>
  );
}

// ── Legacy compatibility icons ────────────────────────────────

/** @deprecated "lunch" を使用してください */
export function IconBowl(props: IconProps): React.ReactElement {
  return <IconLunch {...props} />;
}

/** @deprecated "transit" を使用してください */
export function IconTrain(props: IconProps): React.ReactElement {
  return <IconTransit {...props} />;
}

/** @deprecated "sightsee" を使用してください */
export function IconSun(props: IconProps): React.ReactElement {
  return <IconSightsee {...props} />;
}

export function IconCloud(props: IconProps): React.ReactElement {
  return (
    <SvgWrapper {...props}>
      <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" />
    </SvgWrapper>
  );
}

/** @deprecated "sleep" を使用してください */
export function IconMoon(props: IconProps): React.ReactElement {
  return <IconSleep {...props} />;
}

// ── KindIcon: kindId → SVG マッピング ─────────────────────────

/** KindIcon の kindId 追加マッピング（旧名 → 新アイコン）。 */
const KIND_ICON_MAP: Record<string, (props: IconProps) => React.ReactElement> = {
  // 標準 kind
  wake:      IconWake,
  sleep:     IconSleep,
  breakfast: IconBreakfast,
  lunch:     IconLunch,
  dinner:    IconDinner,
  eatout:    IconEatout,
  cook:      IconCook,
  routine:   IconRoutine,
  transit:   IconTransit,
  shopping:  IconShopping,
  sightsee:  IconSightsee,
  study:     IconStudy,
  bath:      IconBath,
  walk:      IconWalk,
  rest:      IconRest,
  lodging:   IconLodging,
  pay:       IconPay,
  // 旧名エイリアス
  morning:   IconBreakfast,
  move:      IconTransit,
  meal:      IconLunch,
  sight:     IconSightsee,
  task:      IconStudy,
  onsen:     IconBath,
  // レガシー互換
  bowl:      IconLunch,
  train:     IconTransit,
  sun:       IconSightsee,
  cloud:     IconCloud,
  moon:      IconSleep,
  // プロジェクトアイコン（kindId として渡されることがある）
  home:      IconHome,
  edit:      IconEdit,
  tag:       IconTag,
  yen:       IconPay,
};

interface KindIconProps extends IconProps {
  kindId: string;
}

/**
 * kindId 文字列からアイコンコンポーネントを解決して描画する。
 * 未知の kindId は null を返す。
 */
export function KindIcon({ kindId, size = 16, className, style }: KindIconProps): React.ReactElement | null {
  const Component = KIND_ICON_MAP[kindId];
  if (!Component) return null;
  return <Component size={size} className={className} style={style} />;
}

// ── ProjectIcon: project name → SVG マッピング ───────────────

const PROJECT_ICON_MAP: Record<string, (props: IconProps) => React.ReactElement> = {
  home:    IconHome,
  torii:   IconTorii,
  sparkle: IconSparkle,
  cap:     IconCap,
  // プロジェクトカラーキーからもアクセス可能にする
  life:    IconSparkle,
  kam:     IconTorii,
  univ:    IconCap,
  sd:      IconSparkle,
};

interface ProjectIconProps extends IconProps {
  name: string;
}

/**
 * プロジェクト名からアイコンコンポーネントを解決して描画する。
 * 未知の name は null を返す。
 */
export function ProjectIcon({ name, size = 16, className, style }: ProjectIconProps): React.ReactElement | null {
  const Component = PROJECT_ICON_MAP[name];
  if (!Component) return null;
  return <Component size={size} className={className} style={style} />;
}

// ── Icon dispatch: IconName → Component ──────────────────────

const ICON_COMPONENT_MAP: Record<IconName, (props: IconProps) => React.ReactElement> = {
  wake:        IconWake,
  sleep:       IconSleep,
  breakfast:   IconBreakfast,
  lunch:       IconLunch,
  dinner:      IconDinner,
  eatout:      IconEatout,
  cook:        IconCook,
  routine:     IconRoutine,
  transit:     IconTransit,
  shopping:    IconShopping,
  sightsee:    IconSightsee,
  study:       IconStudy,
  bath:        IconBath,
  walk:        IconWalk,
  rest:        IconRest,
  lodging:     IconLodging,
  pay:         IconPay,
  home:        IconHome,
  torii:       IconTorii,
  sparkle:     IconSparkle,
  cap:         IconCap,
  plus:        IconPlus,
  "chev-down": IconChevDown,
  "chev-left": IconChevLeft,
  "chev-right":IconChevRight,
  close:       IconClose,
  check:       IconCheck,
  edit:        IconEdit,
  "add-next":  IconAddNext,
  "add-child": IconAddChild,
  "arrow-up":  IconArrowUp,
  "arrow-down":IconArrowDown,
  "indent-r":  IconIndentR,
  "indent-l":  IconIndentL,
  more:        IconMore,
  note:        IconNote,
  calendar:    IconCalendar,
  tag:         IconTag,
  folder:      IconFolder,
  yen:         IconYen,
  stack:       IconStack,
  cog:         IconCog,
  list:        IconList,
  bowl:        IconBowl,
  train:       IconTrain,
  sun:         IconSun,
  cloud:       IconCloud,
  moon:        IconMoon,
};

interface IconDispatchProps extends IconProps {
  name: IconName;
}

/**
 * IconName 文字列からアイコンコンポーネントを動的に描画する汎用コンポーネント。
 */
export function Icon({ name, ...rest }: IconDispatchProps): React.ReactElement {
  const Component = ICON_COMPONENT_MAP[name];
  return <Component {...rest} />;
}
