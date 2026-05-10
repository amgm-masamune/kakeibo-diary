import { z } from "zod";
import { router, publicProcedure } from "../trpc";
import { prisma } from "@kakeibo/proto1-db";
import { startDaily } from "../services/dailyService";

const RECORD_INCLUDE = {
  recordTags: { include: { tag: true } },
  payments: true,
  ownedActivities: {
    include: {
      recordTags: { include: { tag: true } },
      payments: true,
    },
    orderBy: { startAt: "asc" as const },
  },
  prevDaily: true,
  nextDaily: true,
} as const;

export const dailyRouter = router({
  // Get a specific daily activity by its ID
  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      return prisma.record.findUniqueOrThrow({
        where: { id: input.id, type: "DAILY_ACTIVITY" },
        include: RECORD_INCLUDE,
      });
    }),

  // Get the daily activity for a specific date (YYYY-MM-DD)
  getByDate: publicProcedure
    .input(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }))
    .query(async ({ input }) => {
      const [year, month, day] = input.date.split("-").map(Number);
      const dayStart = new Date(year, month - 1, day, 0, 0, 0, 0);
      const dayEnd = new Date(year, month - 1, day, 23, 59, 59, 999);

      return prisma.record.findFirst({
        where: {
          type: "DAILY_ACTIVITY",
          startAt: { gte: dayStart, lte: dayEnd },
        },
        include: RECORD_INCLUDE,
      });
    }),

  // List all daily activities (newest first)
  list: publicProcedure
    .input(
      z.object({
        limit: z.number().int().positive().max(100).default(30),
        cursor: z.string().optional(),
      }),
    )
    .query(async ({ input }) => {
      const items = await prisma.record.findMany({
        where: { type: "DAILY_ACTIVITY" },
        include: { recordTags: { include: { tag: true } }, payments: true },
        orderBy: { startAt: "desc" },
        take: input.limit + 1,
        ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
      });

      let nextCursor: string | undefined;
      if (items.length > input.limit) {
        nextCursor = items.pop()!.id;
      }
      return { items, nextCursor };
    }),

  // Start a new daily activity for today, optionally closing the previous one
  start: publicProcedure
    .input(
      z.object({
        date: z.string().datetime(),
        closePrevAt: z.string().datetime().optional(),
      }),
    )
    .mutation(async ({ input }) => {
      return startDaily(
        new Date(input.date),
        input.closePrevAt ? new Date(input.closePrevAt) : undefined,
      );
    }),
});

