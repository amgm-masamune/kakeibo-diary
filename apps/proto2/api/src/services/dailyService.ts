import { prisma } from "@kakeibo/proto2-db";
import { format, addDays, startOfMonth, endOfMonth, startOfYear, endOfYear } from "date-fns";

export async function getDailyTagId(): Promise<string> {
  const tag = await prisma.tag.findUniqueOrThrow({ where: { name: "デイリー" } });
  return tag.id;
}

async function ensureYearlyCreated(year: number): Promise<string> {
  const existing = await prisma.record.findFirst({
    where: { type: "YEARLY_ACTIVITY", year },
  });
  if (existing) return existing.id;
  const created = await prisma.record.create({
    data: {
      type: "YEARLY_ACTIVITY",
      title: `${year}年`,
      year,
      startAt: startOfYear(new Date(year, 0, 1)),
      endAt: endOfYear(new Date(year, 0, 1)),
    },
  });
  return created.id;
}

async function ensureMonthlyCreated(year: number, month: number, yearlyId: string): Promise<string> {
  const existing = await prisma.record.findFirst({
    where: { type: "MONTHLY_ACTIVITY", year, month },
  });
  if (existing) return existing.id;
  const date = new Date(year, month - 1, 1);
  const created = await prisma.record.create({
    data: {
      type: "MONTHLY_ACTIVITY",
      title: `${year}年${month}月`,
      year,
      month,
      startAt: startOfMonth(date),
      endAt: endOfMonth(date),
      monthlyYearlyId: yearlyId,
    },
  });
  return created.id;
}

export async function ensureNextDailyCreated(prevDailyId: string): Promise<void> {
  const prevDaily = await prisma.record.findUniqueOrThrow({
    where: { id: prevDailyId },
    include: { nextDaily: true },
  });
  if (prevDaily.nextDaily) return;
  if (!prevDaily.endAt) return;

  const nextDay = new Date(prevDaily.endAt);
  const year = nextDay.getFullYear();
  const month = nextDay.getMonth() + 1;

  const tagId = await getDailyTagId();

  await prisma.$transaction(async (tx) => {
    const yearlyId = await ensureYearlyCreated(year);
    const monthlyId = await ensureMonthlyCreated(year, month, yearlyId);

    await tx.record.create({
      data: {
        type: "DAILY_ACTIVITY",
        title: format(nextDay, "yyyy/MM/dd"),
        startAt: prevDaily.endAt!,
        prevDailyId: prevDailyId,
        monthlyId,
        yearlyId,
        recordTags: {
          create: [{ tagId }],
        },
      },
    });
  });
}

export async function startDaily(date: Date, closePrevAt?: Date): Promise<string> {
  const tagId = await getDailyTagId();
  const year = date.getFullYear();
  const month = date.getMonth() + 1;

  // Find the last daily
  const lastDaily = await prisma.record.findFirst({
    where: { type: "DAILY_ACTIVITY" },
    orderBy: { startAt: "desc" },
  });

  let startAt: Date;
  let prevDailyId: string | undefined;

  if (lastDaily) {
    if (closePrevAt) {
      await prisma.record.update({
        where: { id: lastDaily.id },
        data: { endAt: closePrevAt },
      });
    }
    startAt = closePrevAt ?? lastDaily.endAt ?? new Date(date.getFullYear(), date.getMonth(), date.getDate(), 6, 0, 0);
    prevDailyId = lastDaily.id;
  } else {
    startAt = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 6, 0, 0);
  }

  const yearlyId = await ensureYearlyCreated(year);
  const monthlyId = await ensureMonthlyCreated(year, month, yearlyId);

  const daily = await prisma.record.create({
    data: {
      type: "DAILY_ACTIVITY",
      title: format(date, "yyyy/MM/dd"),
      startAt,
      prevDailyId,
      monthlyId,
      yearlyId,
      recordTags: { create: [{ tagId }] },
    },
  });

  return daily.id;
}
