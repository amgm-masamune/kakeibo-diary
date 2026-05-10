import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistance, isToday, isYesterday, isTomorrow } from "date-fns";
import { ja } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(date: Date | string): string {
  return format(new Date(date), "HH:mm");
}

export function formatDate(date: Date | string): string {
  return format(new Date(date), "yyyy/MM/dd (E)", { locale: ja });
}

export function formatDateShort(date: Date | string): string {
  const d = new Date(date);
  if (isToday(d)) return "今日";
  if (isYesterday(d)) return "昨日";
  if (isTomorrow(d)) return "明日";
  return format(d, "M/d (E)", { locale: ja });
}

export function formatDateParam(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function formatAmount(amount: number): string {
  return `¥${amount.toLocaleString("ja-JP")}`;
}

export function formatDuration(startAt: Date | string, endAt?: Date | string | null): string {
  const start = new Date(startAt);
  if (!endAt) return `${formatTime(start)} 〜`;
  const end = new Date(endAt);
  const minutes = Math.round((end.getTime() - start.getTime()) / 60000);
  if (minutes < 60) return `${minutes}分`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}時間${mins}分` : `${hours}時間`;
}

export function todayParam(): string {
  return formatDateParam(new Date());
}
