import { atom } from "jotai";
import type { DailyId } from "@/lib/domain/types";
import { atomWithStorage } from "jotai/utils";
import type { Activity, ActivityId } from "@/lib/domain/types";
import { todayYmd } from "@/lib/formatters";
import { DEFAULT_WEEK_START, type WeekStartDay } from "@/lib/domain/calendar";

/** デイリーページ上部のカレンダー表示モード。 */
export type CalendarMode = "week" | "month";
export const calendarModeAtom = atomWithStorage<CalendarMode>("ui.calendarMode", "week");

/**
 * 週の開始曜日（0=日, 1=月, 5=金, 6=土）。
 * 週カレンダー・月カレンダーの両方の週の起点に使う。
 */
export const weekStartDayAtom = atomWithStorage<WeekStartDay>(
  "ui.weekStartDay",
  DEFAULT_WEEK_START,
);

/** タイムラインにプロジェクトブロックヘッダーを表示するかどうか。 */
export const showProjectHeaderAtom = atomWithStorage<boolean>("ui.showProjectHeader", true);

/** 現在フォーカス中の日付（YYYY-MM-DD 形式）。 */
export const focusedDateAtom = atom<string>(todayYmd());

/** ハイライト中のボトムナビタブ。 */
export type NavTab = "daily" | "projects" | "tags" | "graph";
export const activeNavAtom = atom<NavTab>("daily");

/** ボトムドロワーに表示中のアクティビティ（null = 閉じている）。 */
export const drawerActivityAtom = atom<Activity | null>(null);

/** "アクティビティを完了" モーダルが開いているかどうか。 */
export const completeModalOpenAtom = atom<boolean>(false);

/** アクティビティ追加シートの開閉状態。 */
export const createSheetOpenAtom = atom<boolean>(false);

/** アクティビティ追加シートのデフォルトプロジェクトID。 */
export const createSheetDefaultProjectIdAtom = atom<string>("");

/** 「続けて記録」モードで開くかどうか。 */
export const createSheetShowOngoingAtom = atom<boolean>(false);

/** デイリー用ドロワー（日記・睡眠情報の編集）の開閉状態。 */
export const dailyDrawerOpenAtom = atom<boolean>(false);

/** アクティビティ追加シートのデフォルトタイトル。 */
export const createSheetDefaultTitleAtom = atom<string>("");

/** アクティビティ追加シートのデフォルトタイプID。 */
export const createSheetDefaultTypeIdAtom = atom<string | null>(null);

// ====== 新統合ドロワー ======

export type DrawerIntent =
  | { mode: "edit"; activityId: ActivityId }
  | {
      mode: "create";
      presetTitle?: string;
      presetTypeId?: string | null;
      anchorId?: ActivityId;
      /** 配置モード（"child" = 基準の子として作成・新規⑨）。未指定時は "after"。 */
      placement?: "after" | "child";
      /** 明示的なデフォルト開始時刻（ISO 日時文字列・新規⑨の子作成で使用）。 */
      startedAt?: string;
      showAnchorSelect?: boolean;
      continueFromLast?: boolean;
    }
  | { mode: "createSleep" };

/** 統合編集ドロワーの表示意図。null = 閉じている。 */
export const drawerIntentAtom = atom<DrawerIntent | null>(null);

/** デイリードロワーの表示対象。null = 閉じている。 */
export const dailyDrawerAtom = atom<{ dailyId: DailyId } | null>(null);
