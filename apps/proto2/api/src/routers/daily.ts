import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";
import { prisma } from "@kakeibo/proto2-db";
import { startDaily, ensureNextDailyCreated } from "../services/dailyService.js";
import { parseISO, startOfDay, endOfDay } from "date-fns";

const dailyInclude = {
  recordTags: { include: { tag: true } },
  payments: { include: { category: true } },
  ownedActivities: {
    include: {
      recordTags: { include: { tag: true } },
      payments: { include: { category: true } },
      children: {
        include: {
          recordTags: { include: { tag: true } },
          payments: { include: { category: true } },
        },
      },
    },
    orderBy: { startAt: "asc" as const },
  },
} as const;

export const dailyRouter = router({
  getByDate: publicProcedure
    .input(z.object({ date: z.string() }))
    .query(async ({ input }) => {
      const d = parseISO(input.date);
      const start = startOfDay(d);
      const end = endOfDay(d);
      return prisma.record.findFirst({
        where: {
          type: "DAILY_ACTIVITY",
          startAt: { gte: start, lte: end },
        },
        include: dailyInclude,
        orderBy: { startAt: "asc" },
      });
    }),

  getTimeline: publicProcedure
    .input(z.object({ dailyId: z.string() }))
    .query(({ input }) =>
      prisma.record.findMany({
        where: {
          dailyId: input.dailyId,
          OR: [{ parentId: null }, { parentId: input.dailyId }],
        },
        include: {
          recordTags: { include: { tag: true } },
          payments: { include: { category: true } },
          children: {
            include: {
              recordTags: { include: { tag: true } },
              payments: { include: { category: true } },
            },
            orderBy: { startAt: "asc" },
          },
        },
        orderBy: { startAt: "asc" },
      })
    ),

  startToday: publicProcedure
    .input(z.object({ closePrevAt: z.string().datetime().optional() }))
    .mutation(async ({ input }) => {
      const now = new Date();
      const closePrevAt = input.closePrevAt ? new Date(input.closePrevAt) : undefined;
      const id = await startDaily(now, closePrevAt);
      return prisma.record.findUniqueOrThrow({
        where: { id },
        include: dailyInclude,
      });
    }),

  list: publicProcedure
    .input(z.object({ limit: z.number().default(30), offset: z.number().default(0) }))
    .query(({ input }) =>
      prisma.record.findMany({
        where: { type: "DAILY_ACTIVITY" },
        include: { recordTags: { include: { tag: true } } },
        orderBy: { startAt: "desc" },
        take: input.limit,
        skip: input.offset,
      })
    ),
});
