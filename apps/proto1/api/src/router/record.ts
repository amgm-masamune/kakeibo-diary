import { z } from "zod";
import { router, publicProcedure } from "../trpc";
import { prisma } from "@kakeibo/proto1-db";
import {
  CreateActivityInputSchema,
  UpdateActivityInputSchema,
  UpdateDailyActivityInputSchema,
  CreateProjectInputSchema,
  UpdateProjectInputSchema,
  RecordListInputSchema,
} from "@kakeibo/proto1-domain";
import { ensureNextDailyActivity } from "../services/dailyService";

const RECORD_INCLUDE = {
  recordTags: { include: { tag: true } },
  payments: true,
  parent: { select: { id: true, type: true, title: true } },
  daily: { select: { id: true, title: true, startAt: true } },
} as const;

export const recordRouter = router({
  list: publicProcedure.input(RecordListInputSchema).query(async ({ input }) => {
    const where: Record<string, unknown> = {};

    if (input.type) where.type = input.type;
    if (input.dailyId) where.dailyId = input.dailyId;
    if (input.parentId !== undefined) where.parentId = input.parentId;

    if (input.tagIds?.length) {
      if (input.tagMode === "AND") {
        where.AND = input.tagIds.map((tagId) => ({
          recordTags: { some: { tagId } },
        }));
      } else {
        where.recordTags = { some: { tagId: { in: input.tagIds } } };
      }
    }

    const andNot: Record<string, unknown>[] = [];
    if (input.excludeTypes?.length) {
      for (const t of input.excludeTypes) andNot.push({ type: t });
    }
    if (input.excludeTagNames?.length) {
      for (const name of input.excludeTagNames) {
        andNot.push({ recordTags: { some: { tag: { name } } } });
      }
    }
    if (andNot.length) where.NOT = andNot;

    const records = await prisma.record.findMany({
      where,
      include: RECORD_INCLUDE,
      orderBy: [{ startAt: "asc" }, { createdAt: "desc" }],
      take: input.limit + 1,
      ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
    });

    let nextCursor: string | undefined;
    if (records.length > input.limit) {
      nextCursor = records.pop()!.id;
    }
    return { records, nextCursor };
  }),

  get: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      return prisma.record.findUniqueOrThrow({
        where: { id: input.id },
        include: {
          ...RECORD_INCLUDE,
          children: {
            include: { ...RECORD_INCLUDE },
            orderBy: { startAt: "asc" },
          },
          prevDaily: { select: { id: true, title: true } },
          nextDaily: { select: { id: true, title: true } },
        },
      });
    }),

  createActivity: publicProcedure
    .input(CreateActivityInputSchema)
    .mutation(async ({ input }) => {
      const { tagIds, payments, startAt, endAt, ...rest } = input;
      return prisma.record.create({
        data: {
          type: "ACTIVITY",
          ...rest,
          startAt: new Date(startAt),
          endAt: endAt ? new Date(endAt) : undefined,
          recordTags: tagIds?.length ? { create: tagIds.map((tagId) => ({ tagId })) } : undefined,
          payments: payments?.length ? { create: payments } : undefined,
        },
        include: RECORD_INCLUDE,
      });
    }),

  updateActivity: publicProcedure
    .input(UpdateActivityInputSchema)
    .mutation(async ({ input }) => {
      const { id, tagIds, payments, startAt, endAt, ...rest } = input;

      const current = await prisma.record.findUniqueOrThrow({
        where: { id },
        include: { nextDaily: true },
      });

      const result = await prisma.$transaction(async (tx) => {
        if (tagIds !== undefined) {
          await tx.recordTag.deleteMany({ where: { recordId: id } });
        }

        return tx.record.update({
          where: { id },
          data: {
            ...rest,
            startAt: startAt ? new Date(startAt) : undefined,
            endAt: endAt === null ? null : endAt ? new Date(endAt) : undefined,
            recordTags:
              tagIds !== undefined
                ? { create: tagIds.map((tagId) => ({ tagId })) }
                : undefined,
            payments:
              payments !== undefined
                ? { deleteMany: {}, create: payments }
                : undefined,
          },
          include: RECORD_INCLUDE,
        });
      });

      // Auto-create next daily if this is a DAILY_ACTIVITY and endAt was just set
      if (current.type === "DAILY_ACTIVITY" && endAt && !current.endAt && !current.nextDaily) {
        await ensureNextDailyActivity(id);
      }

      return result;
    }),

  updateDailyActivity: publicProcedure
    .input(UpdateDailyActivityInputSchema)
    .mutation(async ({ input }) => {
      const { id, startAt, endAt, ...rest } = input;

      const current = await prisma.record.findUniqueOrThrow({
        where: { id },
        include: { nextDaily: true },
      });

      const result = await prisma.record.update({
        where: { id },
        data: {
          ...rest,
          startAt: startAt ? new Date(startAt) : undefined,
          endAt: endAt === null ? null : endAt ? new Date(endAt) : undefined,
        },
        include: RECORD_INCLUDE,
      });

      if (endAt && !current.endAt && !current.nextDaily) {
        await ensureNextDailyActivity(id);
      }

      return result;
    }),

  createProject: publicProcedure
    .input(CreateProjectInputSchema)
    .mutation(async ({ input }) => {
      return prisma.record.create({
        data: { type: "PROJECT", ...input },
        include: RECORD_INCLUDE,
      });
    }),

  updateProject: publicProcedure
    .input(UpdateProjectInputSchema)
    .mutation(async ({ input }) => {
      const { id, ...rest } = input;
      return prisma.record.update({
        where: { id },
        data: rest,
        include: RECORD_INCLUDE,
      });
    }),

  delete: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      return prisma.record.delete({ where: { id: input.id } });
    }),

  // Search records by title prefix (for parent record picker)
  search: publicProcedure
    .input(z.object({ query: z.string(), limit: z.number().int().positive().default(10) }))
    .query(async ({ input }) => {
      return prisma.record.findMany({
        where: { title: { contains: input.query, mode: "insensitive" } },
        select: { id: true, type: true, title: true },
        take: input.limit,
        orderBy: { updatedAt: "desc" },
      });
    }),
});

