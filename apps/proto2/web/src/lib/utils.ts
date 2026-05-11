import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, isToday, isYesterday, isTomorrow } from "date-fns";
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

export function todayParam(): string {
  return formatDateParam(new Date());
}

export function formatYearMonth(year: number, month: number): string {
  return `${year}年${month}月`;
}

export function toLocalDateTimeInput(date: Date): string {
  return format(date, "yyyy-MM-dd'T'HH:mm");
}
