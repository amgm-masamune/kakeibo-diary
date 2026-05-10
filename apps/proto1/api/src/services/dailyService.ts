import { prisma } from "@kakeibo/proto1-db";
import { format, setHours, setMinutes, setSeconds, setMilliseconds } from "date-fns";

// Returns the tag ID for "„ÉÅEÇ§„É™„Éº", creating it if missing
async function getDailyTagId(): Promise<string> {
  const tag = await prisma.tag.findUnique({ where: { name: "„ÉÅEÇ§„É™„Éº" } });
  if (!tag) throw new Error('System tag "„ÉÅEÇ§„É™„Éº" not found. Run db:seed first.');
  return tag.id;
}

// Creates the next DailyActivity after the given one, if not already existing
export async function ensureNextDailyActivity(dailyId: string): Promise<void> {
  const daily = await prisma.record.findUnique({
    where: { id: dailyId },
    include: { nextDaily: true },
  });

  if (!daily || !daily.endAt || daily.nextDaily) return;

  const dailyTagId = await getDailyTagId();
  const nextDate = new Date(daily.endAt);

  await prisma.record.create({
    data: {
      type: "DAILY_ACTIVITY",
      title: format(nextDate, "yyyy/MM/dd"),
      startAt: daily.endAt,
      prevDailyId: daily.id,
      recordTags: { create: [{ tagId: dailyTagId }] },
    },
  });
}

// Starts a new daily for the given date, closing the previous one at `closePrevAt`
export async function startDaily(
  date: Date,
  closePrevAt?: Date,
): Promise<{ dailyId: string }> {
  const dailyTagId = await getDailyTagId();

  // Find the last DailyActivity (without a nextDaily)
  const lastDaily = await prisma.record.findFirst({
    where: { type: "DAILY_ACTIVITY", nextDaily: null },
    orderBy: { startAt: "desc" },
  });

  // Close the previous daily if requested
  if (lastDaily && closePrevAt && !lastDaily.endAt) {
    await prisma.record.update({
      where: { id: lastDaily.id },
      data: { endAt: closePrevAt },
    });
  }

  // Compute startAt: prevDaily.endAt or 06:00 of date
  const startAt =
    lastDaily?.endAt ??
    setMilliseconds(setSeconds(setMinutes(setHours(date, 6), 0), 0), 0);

  const created = await prisma.record.create({
    data: {
      type: "DAILY_ACTIVITY",
      title: format(date, "yyyy/MM/dd"),
      startAt,
      prevDailyId: lastDaily?.id,
      recordTags: { create: [{ tagId: dailyTagId }] },
    },
  });

  return { dailyId: created.id };
}

