export function formatTime(iso: string): string {
  const d = new Date(iso);
  const h = d.getHours().toString().padStart(2, "0");
  const m = d.getMinutes().toString().padStart(2, "0");
  return `${h}:${m}`;
}

export function formatDate(ymd: string): string {
  const d = new Date(ymd + "T00:00:00");
  const yyyy = d.getFullYear();
  const mm = (d.getMonth() + 1).toString().padStart(2, "0");
  const dd = d.getDate().toString().padStart(2, "0");
  const wd = ["日", "月", "火", "水", "木", "金", "土"][d.getDay()];
  return `${yyyy}-${mm}-${dd} (${wd})`;
}

export function formatShortDate(ymd: string): string {
  const d = new Date(ymd + "T00:00:00");
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function formatYen(amount: number): string {
  return `¥${Math.round(amount).toLocaleString()}`;
}

export function todayYmd(): string {
  // Date.now() を使うことで vi.setSystemTime による fakeTimers の影響を受ける
  const d = new Date(Date.now());
  const yyyy = d.getFullYear();
  const mm = (d.getMonth() + 1).toString().padStart(2, "0");
  const dd = d.getDate().toString().padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function durationLabel(startedAt: string, endedAt: string | null): string {
  const end = endedAt ? Date.parse(endedAt) : Date.now();
  const ms = Math.max(0, end - Date.parse(startedAt));
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}分`;
  if (m === 0) return `${h}時間`;
  return `${h}時間${m}分`;
}

/** "1h 30m" / "45m" 形式の時間短縮表示。プロトタイプで使用する英語風フォーマット。 */
export function durationShort(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h${m}m`;
}

/** 2つの ISO 日時文字列の分差を返す（endedAt が null の場合は現在時刻を使用）。 */
export function minutesBetween(startedAt: string, endedAt: string | null): number {
  const end = endedAt ? Date.parse(endedAt) : Date.now();
  return Math.max(0, Math.round((end - Date.parse(startedAt)) / 60000));
}

/** ISO 日時から "06:50" 形式の文字列を返す。24時間超（"25:00"）にも対応。 */
export function formatTimeOfDay(iso: string, dayStart: string | null = null): string {
  const t = new Date(iso);
  if (!dayStart) return formatTime(iso);
  const base = new Date(dayStart);
  const sameDay = t.toDateString() === base.toDateString();
  if (sameDay) return formatTime(iso);
  const hOffset = Math.floor((t.getTime() - new Date(base.toDateString()).getTime()) / 3600000);
  const m = t.getMinutes().toString().padStart(2, "0");
  return `${hOffset.toString().padStart(2, "0")}:${m}`;
}

/**
 * ISO 日時文字列をローカルタイムゾーンの YYYY-MM-DD に変換する。
 * `startedAt` 等のUTC ISO文字列を focusedDate（ローカル日付）と比較するために使う。
 */
export function localYmd(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** `<input type="datetime-local">` 用のローカル ISO 日時文字列を返す。 */
export function toDatetimeLocalInput(iso: string): string {
  const d = new Date(iso);
  const yyyy = d.getFullYear();
  const mm = (d.getMonth() + 1).toString().padStart(2, "0");
  const dd = d.getDate().toString().padStart(2, "0");
  const hh = d.getHours().toString().padStart(2, "0");
  const mi = d.getMinutes().toString().padStart(2, "0");
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}

export function fromDatetimeLocalInput(local: string): string {
  return new Date(local).toISOString();
}

/**
 * "YYYY-MM-DDTHH:mm" 形式のローカル datetime-local 文字列を日付部と時刻部に分割する。
 * 空文字の場合は両方空文字を返す。
 */
export function splitDateTime(local: string): { date: string; time: string } {
  if (!local) return { date: "", time: "" };
  const [date = "", time = ""] = local.split("T");
  return { date, time };
}

/**
 * 日付（YYYY-MM-DD）と時刻（HH:mm）を "YYYY-MM-DDTHH:mm" 形式に結合する。
 * date が空なら ""（無効）。time が空なら "00:00" を補う。
 */
export function joinDateTime(date: string, time: string): string {
  if (!date) return "";
  return `${date}T${time || "00:00"}`;
}

/**
 * ローカル日付（YYYY-MM-DD）と時刻（HH:mm）を ISO 日時文字列に変換する。
 * `new Date(\`${ymd}T${hhmm}:00\`).toISOString()` 相当。
 */
export function combineLocalDateTime(ymd: string, hhmm: string): string {
  return new Date(`${ymd}T${hhmm}:00`).toISOString();
}
