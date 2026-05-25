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
  const d = new Date();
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

/** "1h 30m" / "45m" — terse English-flavored duration used in the prototype. */
export function durationShort(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h${m}m`;
}

/** Minutes between two ISO datetime strings (endedAt may be null → now). */
export function minutesBetween(startedAt: string, endedAt: string | null): number {
  const end = endedAt ? Date.parse(endedAt) : Date.now();
  return Math.max(0, Math.round((end - Date.parse(startedAt)) / 60000));
}

/** "06:50" formatted from an ISO datetime, supporting >24h ("25:00"). */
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

/** ISO datetime input value (local) for <input type="datetime-local">. */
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
