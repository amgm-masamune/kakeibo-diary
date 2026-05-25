import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";
import type { Activity } from "@/lib/domain/types";
import { todayYmd } from "@/lib/formatters";

/** Calendar view mode at the top of the daily page. */
export type CalendarMode = "week" | "month";
export const calendarModeAtom = atomWithStorage<CalendarMode>("ui.calendarMode", "week");

/** Show project block headers in the timeline. */
export const showProjectHeaderAtom = atomWithStorage<boolean>("ui.showProjectHeader", true);

/** Currently focused day in YYYY-MM-DD form. */
export const focusedDateAtom = atom<string>(todayYmd());

/** Which bottom-nav tab is highlighted. */
export type NavTab = "daily" | "projects" | "tags" | "graph";
export const activeNavAtom = atom<NavTab>("daily");

/** The Activity currently shown inside the bottom drawer (null = closed). */
export const drawerActivityAtom = atom<Activity | null>(null);

/** Whether the "complete activity" modal is open. */
export const completeModalOpenAtom = atom<boolean>(false);
