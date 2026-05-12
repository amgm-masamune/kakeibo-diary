/**
 * 与えられた日付 (YYYY-MM-DD) の 00:00:00 を表す Date を返す（ローカルタイム解釈）。
 */
export const startOfDay = (date: string | Date): Date => {
  const d = typeof date === "string" ? new Date(`${date}T00:00:00`) : new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

export const endOfDay = (date: string | Date): Date => {
  const d = startOfDay(date);
  d.setHours(23, 59, 59, 999);
  return d;
};

export const startOfMonth = (date: Date): Date => {
  const d = new Date(date);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
};

export const startOfYear = (date: Date): Date => {
  const d = new Date(date);
  d.setMonth(0, 1);
  d.setHours(0, 0, 0, 0);
  return d;
};

export const formatYMD = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const monthlyTitle = (d: Date): string =>
  `${d.getFullYear()}年${d.getMonth() + 1}月`;

export const yearlyTitle = (d: Date): string => `${d.getFullYear()}年`;

export const dailyTitle = (d: Date): string =>
  `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} の1日`;
