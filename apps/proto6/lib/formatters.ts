const JST_TZ = "Asia/Tokyo";

export function formatTime(iso: string): string {
  const d = new Date(iso);
  // Use Asia/Tokyo to keep prototype consistent across environments
  const fmt = new Intl.DateTimeFormat("ja-JP", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: JST_TZ,
  });
  return fmt.format(d);
}

export function formatTimeRange(start: string, end?: string | null): string {
  const s = formatTime(start);
  const e = end ? formatTime(end) : "未完了";
  return `${s} 〜 ${e}`;
}

export function formatDuration(start: string, end?: string | null): string {
  const ms = (end ? new Date(end).getTime() : Date.now()) - new Date(start).getTime();
  if (ms < 0) return "0分";
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `${mins}分`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}時間` : `${h}時間${m}分`;
}

export function formatAmount(amount: number): string {
  return `¥${amount.toLocaleString("ja-JP")}`;
}

export function dateKey(iso: string): string {
  const d = new Date(iso);
  const y = d.toLocaleDateString("ja-JP", { year: "numeric", timeZone: JST_TZ });
  const m = d.toLocaleDateString("ja-JP", { month: "2-digit", timeZone: JST_TZ });
  const day = d.toLocaleDateString("ja-JP", { day: "2-digit", timeZone: JST_TZ });
  return `${y.replace("年", "")}-${m.replace("月", "").padStart(2, "0")}-${day.replace("日", "").padStart(2, "0")}`;
}

export function jstYmd(iso: string): { y: number; m: number; d: number } {
  // Convert to JST and extract YMD parts
  const date = new Date(iso);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JST_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  return { y: get("year"), m: get("month"), d: get("day") };
}

export function ymdString(iso: string): string {
  const { y, m, d } = jstYmd(iso);
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function weekdayJP(iso: string): string {
  const wd = ["日", "月", "火", "水", "木", "金", "土"];
  const date = new Date(iso);
  // Compute weekday in JST
  const jst = new Date(date.toLocaleString("en-US", { timeZone: JST_TZ }));
  return wd[jst.getDay()];
}

export function startOfDayJST(ymd: string): Date {
  return new Date(`${ymd}T00:00:00+09:00`);
}

export function addDaysYmd(ymd: string, delta: number): string {
  const d = startOfDayJST(ymd);
  d.setDate(d.getDate() + delta);
  return ymdString(d.toISOString());
}

export function isSameDayJST(a: string, b: string): boolean {
  return ymdString(a) === ymdString(b);
}
