/**
 * ローカル時刻 21:00 以降なら翌日を返す（21時ルール）。
 * @param nowIso ISO 日時文字列（new Date().toISOString()）
 * @returns YYYY-MM-DD
 */
export function initialDisplayDate(nowIso: string): string {
  const d = new Date(nowIso);
  if (d.getHours() >= 21) {
    const next = new Date(d);
    next.setDate(d.getDate() + 1);
    return next.toISOString().slice(0, 10);
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
