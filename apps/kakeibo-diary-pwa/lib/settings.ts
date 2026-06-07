/**
 * アプリ全体の設定（localStorage に保存）。
 * 設定画面が整備されるまでの暫定実装。
 */

/** デイリー境界モード。①固定時刻 / ②睡眠起床 の排他設定。 */
export type DailyBoundaryMode = "fixed" | "wake";

/** localStorage キー定数 */
const BOUNDARY_MODE_KEY = "dailyBoundaryMode" as const;
const FIXED_TIME_KEY = "dailyFixedBoundaryTime" as const;

/**
 * デイリー境界モードを読み込む。
 * 未設定の場合は既定値 "wake"（②睡眠起床）を返す。
 * localStorage にアクセスできない環境（SSR・テスト）では "wake" を返す。
 */
export function readBoundaryMode(): DailyBoundaryMode {
  try {
    if (typeof window === "undefined") return "wake";
    const raw = localStorage.getItem(BOUNDARY_MODE_KEY);
    if (raw === "fixed" || raw === "wake") return raw;
    return "wake";
  } catch {
    return "wake";
  }
}

/**
 * デイリー境界モードを保存する。
 * localStorage にアクセスできない環境ではサイレントに失敗する。
 * @param mode - "fixed"（①固定時刻）または "wake"（②睡眠起床）
 */
export function writeBoundaryMode(mode: DailyBoundaryMode): void {
  try {
    localStorage.setItem(BOUNDARY_MODE_KEY, mode);
  } catch {
    // SSR またはストレージ無効環境では無視
  }
}

/**
 * 固定境界時刻（"HH:mm" 形式）を読み込む。
 * 未設定の場合は既定値 "06:00" を返す。
 * localStorage にアクセスできない環境では "06:00" を返す。
 */
export function readFixedBoundaryTime(): string {
  try {
    if (typeof window === "undefined") return "06:00";
    return localStorage.getItem(FIXED_TIME_KEY) ?? "06:00";
  } catch {
    return "06:00";
  }
}

/**
 * 固定境界時刻（"HH:mm" 形式）を保存する。
 * 不正なフォーマットの場合は Error を投げる。
 * localStorage にアクセスできない環境ではサイレントに失敗する。
 * @param time - "HH:mm" 形式の時刻文字列
 */
export function writeFixedBoundaryTime(time: string): void {
  if (!/^\d{2}:\d{2}$/.test(time)) {
    throw new Error(`固定境界時刻のフォーマットが不正です: ${time}（"HH:mm" 形式で指定してください）`);
  }
  try {
    localStorage.setItem(FIXED_TIME_KEY, time);
  } catch {
    // SSR またはストレージ無効環境では無視
  }
}

/**
 * 指定した日付（YYYY-MM-DD）と固定時刻（HH:mm）から ISO 日時文字列を生成する。
 * @param date - "YYYY-MM-DD" 形式の日付
 * @param time - "HH:mm" 形式の時刻
 */
export function buildFixedBoundaryAt(date: string, time: string): string {
  return `${date}T${time}:00`;
}
