/**
 * 週・月カレンダーの日付計算を担うドメイン純関数群。
 *
 * すべて **ローカルタイムゾーン** で日付を扱い、`Date.toISOString()`（UTC変換）を
 * 介さないことで、JST 等の環境でカレンダーが1日ずれる不具合を防ぐ。
 * 週カレンダーと月カレンダーは本モジュールの `weekStart` 起点に揃える。
 */

/** 週の開始曜日。0=日, 1=月, 5=金, 6=土（設定で選択可能な値）。 */
export type WeekStartDay = 0 | 1 | 5 | 6;

/** 週の開始曜日の既定値（日曜）。 */
export const DEFAULT_WEEK_START: WeekStartDay = 0;

const WEEKDAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"] as const;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** "YYYY-MM-DD" をローカル深夜の Date に変換する。 */
function parseYmd(ymd: string): Date {
  return new Date(`${ymd}T00:00:00`);
}

/** ローカル Date を "YYYY-MM-DD" に整形する（UTC変換しない）。 */
function formatYmd(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/**
 * "YYYY-MM-DD" を n 日ずらした "YYYY-MM-DD" を返す。
 * 月またぎ・年またぎは Date の正規化に従う。
 */
export function addDaysYmd(ymd: string, n: number): string {
  const d = parseYmd(ymd);
  d.setDate(d.getDate() + n);
  return formatYmd(d);
}

/**
 * "YYYY-MM-DD" の月を n ヶ月ずらした "YYYY-MM-DD" を返す。
 * 日は移動先の月末でクランプする（例: 1/31 の翌月→2/28）。
 */
export function addMonthsYmd(ymd: string, n: number): string {
  const d = parseYmd(ymd);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return formatYmd(d);
}

/**
 * `weekStart` を起点として、`ymd` を含む週の開始日（"YYYY-MM-DD"）を返す。
 */
export function weekStartOf(ymd: string, weekStart: WeekStartDay): string {
  const d = parseYmd(ymd);
  const diff = (d.getDay() - weekStart + 7) % 7;
  d.setDate(d.getDate() - diff);
  return formatYmd(d);
}

/**
 * `weekStart` を起点として、`ymd` を含む週の7日分の "YYYY-MM-DD" を返す。
 */
export function getWeekDates(ymd: string, weekStart: WeekStartDay): string[] {
  const start = weekStartOf(ymd, weekStart);
  return Array.from({ length: 7 }, (_, i) => addDaysYmd(start, i));
}

/**
 * `weekStart` を起点に並べ替えた曜日見出し（日本語1文字）を返す。
 */
export function weekdayHeaders(weekStart: WeekStartDay): string[] {
  return Array.from({ length: 7 }, (_, i) => WEEKDAY_LABELS[(weekStart + i) % 7]);
}

/**
 * 月グリッドで月初セルの前に必要な空白セル数を返す（`weekStart` 起点）。
 * @param year 西暦
 * @param month 1〜12
 */
export function monthLeadingBlanks(
  year: number,
  month: number,
  weekStart: WeekStartDay,
): number {
  const firstDow = new Date(year, month - 1, 1).getDay();
  return (firstDow - weekStart + 7) % 7;
}

/** 「今日」ボタンの飛び先解決に使うデイリーの最小形。 */
export interface TodayTargetDaily {
  /** 代表日付 "YYYY-MM-DD"。 */
  date: string;
  /** 終了境界。null なら進行中（未完了）。 */
  endSeparatorId: string | null;
}

/**
 * 「今日」ボタンの飛び先を解決する。
 * 1) 進行中デイリー（endSeparatorId === null）があれば、その中で最新日付のもの。
 * 2) なければ最後（最新）の完了デイリーの翌日。
 * 3) どちらも無ければ暦上の今日（`calendarToday`）。
 *
 * @param dailies 全デイリー（解決済み）の最小形配列
 * @param calendarToday 暦上の今日（"YYYY-MM-DD"）
 */
export function resolveTodayTarget(
  dailies: readonly TodayTargetDaily[],
  calendarToday: string,
): string {
  const ongoing = dailies.filter((d) => d.endSeparatorId === null);
  if (ongoing.length > 0) {
    return ongoing.reduce((latest, d) => (d.date > latest.date ? d : latest)).date;
  }
  if (dailies.length > 0) {
    const last = dailies.reduce((latest, d) => (d.date > latest.date ? d : latest));
    return addDaysYmd(last.date, 1);
  }
  return calendarToday;
}
