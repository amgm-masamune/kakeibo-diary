import type { PrismaClient } from "@kakeibo/proto3-db";
import { SYSTEM_TAG_NAMES } from "@kakeibo/proto3-domain";
import {
  dailyTitle,
  endOfDay,
  monthlyTitle,
  startOfDay,
  startOfMonth,
  startOfYear,
  yearlyTitle,
} from "./dateUtil";

/** Find DAILY_ACTIVITY whose startAt is within the given local date. */
export async function findDailyByDate(prisma: PrismaClient, date: Date) {
  return prisma.record.findFirst({
    where: {
      type: "DAILY_ACTIVITY",
      startAt: { gte: startOfDay(date), lte: endOfDay(date) },
    },
    orderBy: { startAt: "asc" },
  });
}

/** Find latest DAILY_ACTIVITY by startAt. */
export async function findLatestDaily(prisma: PrismaClient) {
  return prisma.record.findFirst({
    where: { type: "DAILY_ACTIVITY" },
    orderBy: { startAt: "desc" },
  });
}

async function getOrCreateMonthly(prisma: PrismaClient, date: Date) {
  const monthStart = startOfMonth(date);
  const monthEnd = new Date(monthStart);
  monthEnd.setMonth(monthEnd.getMonth() + 1);

  const existing = await prisma.record.findFirst({
    where: {
      type: "MONTHLY_ACTIVITY",
      startAt: monthStart,
    },
  });
  if (existing) return existing;

  const monthlyTag = await prisma.tag.findUnique({
    where: { name: SYSTEM_TAG_NAMES.MONTHLY },
  });

  const yearly = await getOrCreateYearly(prisma, date);

  return prisma.record.create({
    data: {
      type: "MONTHLY_ACTIVITY",
      title: monthlyTitle(date),
      startAt: monthStart,
      parentId: yearly.id,
      recordTags: monthlyTag
        ? { create: [{ tagId: monthlyTag.id }] }
        : undefined,
    },
  });
}

async function getOrCreateYearly(prisma: PrismaClient, date: Date) {
  const yearStart = startOfYear(date);
  const existing = await prisma.record.findFirst({
    where: { type: "YEARLY_ACTIVITY", startAt: yearStart },
  });
  if (existing) return existing;

  const yearlyTag = await prisma.tag.findUnique({
    where: { name: SYSTEM_TAG_NAMES.YEARLY },
  });

  return prisma.record.create({
    data: {
      type: "YEARLY_ACTIVITY",
      title: yearlyTitle(date),
      startAt: yearStart,
      recordTags: yearlyTag
        ? { create: [{ tagId: yearlyTag.id }] }
        : undefined,
    },
  });
}

/**
 * Create a new DailyActivity attached to monthly/yearly ancestors.
 * Returns the created Daily record (with relations).
 */
export async function createDaily(
  prisma: PrismaClient,
  args: {
    startAt: Date;
    prevDailyId?: string | null;
  },
) {
  const dailyTag = await prisma.tag.findUnique({
    where: { name: SYSTEM_TAG_NAMES.DAILY },
  });

  return prisma.$transaction(async (tx) => {
    const monthly = await getOrCreateMonthly(tx as unknown as PrismaClient, args.startAt);

    const daily = await tx.record.create({
      data: {
        type: "DAILY_ACTIVITY",
        title: dailyTitle(args.startAt),
        startAt: args.startAt,
        parentId: monthly.id,
        prevDailyId: args.prevDailyId ?? null,
        recordTags: dailyTag
          ? { create: [{ tagId: dailyTag.id }] }
          : undefined,
      },
    });
    return daily;
  });
}

/**
 * "+デイリーを開始" trigger (T2 in business-rules.md).
 * - 最後の Daily の endAt が null なら、現在時刻で確定する。
 *   - その確定により T1 が連鎖し、新しい Daily が自動生成される。
 * - 表示日（targetDate）に Daily が既にあればそれを返す。
 *   無ければ、新たに当日の Daily を生成（startAt は targetDate の現在時刻 or 06:00 of target）。
 */
export async function startDailyForDate(
  prisma: PrismaClient,
  targetDate: Date,
  now: Date = new Date(),
) {
  const existing = await findDailyByDate(prisma, targetDate);
  if (existing) return existing;

  const latest = await findLatestDaily(prisma);

  if (latest && latest.endAt == null) {
    // Close the open daily with now → triggers T1 implicitly by re-using createDaily for the next day.
    await prisma.record.update({
      where: { id: latest.id },
      data: { endAt: now },
    });
    // If the close moves us to targetDate, create a daily for targetDate that follows latest.
    const start = isSameDay(now, targetDate) ? now : startOfDayAt6(targetDate);
    return createDaily(prisma, {
      startAt: start,
      prevDailyId: latest.id,
    });
  }

  // No open daily. Start one for targetDate.
  const start = isSameDay(now, targetDate) ? now : startOfDayAt6(targetDate);
  return createDaily(prisma, {
    startAt: start,
    prevDailyId: latest?.id ?? null,
  });
}

/**
 * T1: when a DailyActivity's endAt transitions null → value, generate the next daily.
 * Called by recordService.updateRecord after detecting the change.
 */
export async function onDailyClosed(
  prisma: PrismaClient,
  closedDaily: { id: string; endAt: Date },
) {
  // If a next daily already exists, skip.
  const next = await prisma.record.findUnique({
    where: { prevDailyId: closedDaily.id },
  });
  if (next) return next;

  return createDaily(prisma, {
    startAt: closedDaily.endAt,
    prevDailyId: closedDaily.id,
  });
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function startOfDayAt6(date: Date) {
  const d = startOfDay(date);
  d.setHours(6, 0, 0, 0);
  return d;
}
