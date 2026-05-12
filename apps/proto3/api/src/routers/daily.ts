import { z } from "zod";
import { publicProcedure, router } from "../trpc";
import {
  findDailyByDate,
  startDailyForDate,
} from "../services/dailyService";
import { startOfDay, endOfDay } from "../services/dateUtil";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const dailyRouter = router({
  /**
   * Get the Daily for a date + activities owned by it (timeline).
   */
  getByDate: publicProcedure
    .input(z.object({ date: dateSchema }))
    .query(async ({ ctx, input }) => {
      const date = new Date(`${input.date}T00:00:00`);
      const daily = await findDailyByDate(ctx.prisma, date);
      if (!daily) {
        return { daily: null, activities: [] };
      }

      const activities = await ctx.prisma.record.findMany({
        where: {
          dailyId: daily.id,
        },
        include: {
          recordTags: { include: { tag: true } },
          payments: true,
          parent: { select: { id: true, title: true, type: true } },
        },
        orderBy: [{ startAt: "asc" }, { createdAt: "asc" }],
      });

      return { daily, activities };
    }),

  /** "+デイリーを開始" trigger. */
  start: publicProcedure
    .input(z.object({ date: dateSchema }))
    .mutation(async ({ ctx, input }) => {
      const target = new Date(`${input.date}T00:00:00`);
      return startDailyForDate(ctx.prisma, target);
    }),

  /** List dates in a month that have a Daily. */
  hasDailyByMonth: publicProcedure
    .input(z.object({ year: z.number().int(), month: z.number().int() }))
    .query(async ({ ctx, input }) => {
      const start = new Date(input.year, input.month - 1, 1, 0, 0, 0, 0);
      const end = new Date(input.year, input.month, 0, 23, 59, 59, 999);
      const dailies = await ctx.prisma.record.findMany({
        where: {
          type: "DAILY_ACTIVITY",
          startAt: { gte: start, lte: end },
        },
        select: { startAt: true },
      });
      return dailies.map((d) => d.startAt);
    }),
});
