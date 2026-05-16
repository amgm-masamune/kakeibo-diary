import { ActivityRecord, AnyRecord, Tag } from './types';

export const DAY_NAMES_JA = ['日', '月', '火', '水', '木', '金', '土'];
export const MONTH_NAMES_JA = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

export function formatTime(isoString: string): string {
  const d = new Date(isoString);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDate(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateKey: string, days: number): string {
  const d = parseDate(dateKey);
  d.setDate(d.getDate() + days);
  return formatDateKey(d);
}

export function addMonths(dateKey: string, months: number): string {
  const d = parseDate(dateKey);
  d.setMonth(d.getMonth() + months);
  return formatDateKey(d);
}

export function getWeekStartDate(dateKey: string): string {
  const d = parseDate(dateKey);
  const dow = d.getDay();
  const monday = new Date(d);
  monday.setDate(d.getDate() - ((dow + 6) % 7));
  return formatDateKey(monday);
}

export function getWeekDates(dateKey: string): string[] {
  const weekStart = getWeekStartDate(dateKey);
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
}

export function getCalendarDates(yearMonth: string): (string | null)[] {
  const [y, m] = yearMonth.split('-').map(Number);
  const firstDay = new Date(y, m - 1, 1);
  const lastDay = new Date(y, m, 0);
  const startDow = (firstDay.getDay() + 6) % 7; // Monday=0
  const totalDays = lastDay.getDate();
  const cells: (string | null)[] = Array(startDow).fill(null);
  for (let d = 1; d <= totalDays; d++) {
    cells.push(formatDateKey(new Date(y, m - 1, d)));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

// Daily activities that start in the evening (>=18:00) represent the next calendar day
export function getDailyRepresentativeDate(startTime: string): string {
  const d = new Date(startTime);
  if (d.getHours() >= 18) {
    const next = new Date(d);
    next.setDate(d.getDate() + 1);
    return formatDateKey(next);
  }
  return formatDateKey(d);
}

export function findDailyForDate(dateKey: string, records: AnyRecord[]): ActivityRecord | undefined {
  return records.find(
    (r): r is ActivityRecord =>
      r.kind === 'activity' &&
      r.tagIds.includes('daily') &&
      getDailyRepresentativeDate(r.startTime) === dateKey
  );
}

export function getActivitiesForDaily(dailyId: string, records: AnyRecord[]): ActivityRecord[] {
  return records.filter(
    (r): r is ActivityRecord =>
      r.kind === 'activity' &&
      !r.tagIds.includes('daily') &&
      r.dailyActivityId === dailyId
  );
}

export interface TimelineItem {
  activity: ActivityRecord;
  children: TimelineItem[];
}

export function buildTimelineTree(dailyId: string, records: AnyRecord[]): TimelineItem[] {
  const dailyActivities = getActivitiesForDaily(dailyId, records);
  const actIds = new Set(dailyActivities.map((a) => a.id));

  const topLevel = dailyActivities.filter((a) => !a.parentId || !actIds.has(a.parentId));

  function buildChildren(parentId: string): TimelineItem[] {
    return dailyActivities
      .filter((a) => a.parentId === parentId)
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
      .map((child) => ({ activity: child, children: buildChildren(child.id) }));
  }

  return topLevel
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .map((act) => ({ activity: act, children: buildChildren(act.id) }));
}

export function getTagById(tagId: string, tags: Tag[]): Tag | undefined {
  return tags.find((t) => t.id === tagId);
}

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function isSystemRecord(record: AnyRecord): boolean {
  return record.id.startsWith('year-') || record.id.startsWith('month-');
}

export function formatDateLabel(dateKey: string): string {
  const d = parseDate(dateKey);
  return `${d.getMonth() + 1}月${d.getDate()}日(${DAY_NAMES_JA[d.getDay()]})`;
}

export function isSameDate(a: string, b: string): boolean {
  return a === b;
}

export function isToday(dateKey: string): boolean {
  return dateKey === '2026-05-13';
}

export function generateId(): string {
  return `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
