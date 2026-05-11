import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";
import { prisma } from "@kakeibo/proto2-db";
import {
  RecordListInputSchema,
  CreateActivityInputSchema,
  UpdateActivityInputSchema,
  UpdateDailyActivityInputSchema,
  CreateProjectInputSchema,
  UpdateProjectInputSchema,
  DeleteRecordInputSchema,
} from "@kakeibo/proto2-domain";
import { ensureNextDailyCreated } from "../services/dailyService.js";
import { deleteRecord } from "../services/recordService.js";

const recordInclude = {
  recordTags: { include: { tag: true } },
  payments: { include: { category: true } },
  children: {
    include: {
      recordTags: { include: { tag: true } },
      payments: { include: { category: true } },
    },
  },
  parent: true,
  prevDaily: true,
  nextDaily: true,
} as const;

export const recordRouter = router({
  list: publicProcedure.input(RecordListInputSchema).query(async ({ input }) => {
    const {
      types,
      excludeTypes,
      tagIds,
      excludeTagIds,
      tagFilterMode,
      parentId,
      dailyId,
      limit,
      offset,
    } = input;

    const where: Record<string, unknown> = {};
    if (types) where.type = { in: types };
    if (excludeTypes) where.type = { ...((where.type as object) ?? {}), notIn: excludeTypes };
    if (parentId !== undefined) where.parentId = parentId;
    if (dailyId) where.dailyId = dailyId;

    if (tagIds && tagIds.length > 0) {
      if (tagFilterMode === "AND") {
        where.AND = tagIds.map((tagId) => ({
          recordTags: { some: { tagId } },
        }));
      } else {
        where.recordTags = { some: { tagId: { in: tagIds } } };
      }
    }

    if (excludeTagIds && excludeTagIds.length > 0) {
      where.recordTags = {
        ...((where.recordTags as object) ?? {}),
        none: { tagId: { in: excludeTagIds } },
      };
    }

    const [records, total] = await Promise.all([
      prisma.record.findMany({
        where,
        include: {
          recordTags: { include: { tag: true } },
          payments: { include: { category: true } },
        },
        orderBy: [{ startAt: "desc" }, { createdAt: "desc" }],
        take: limit,
        skip: offset,
      }),
      prisma.record.count({ where }),
    ]);

    return { records, total };
  }),

  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(({ input }) =>
      prisma.record.findUniqueOrThrow({
        where: { id: input.id },
        include: recordInclude,
      })
    ),

  search: publicProcedure
    .input(z.object({ q: z.string(), excludeId: z.string().optional() }))
    .query(({ input }) =>
      prisma.record.findMany({
        where: {
          title: { contains: input.q, mode: "insensitive" },
          id: input.excludeId ? { not: input.excludeId } : undefined,
        },
        select: { id: true, title: true, type: true },
        take: 10,
      })
    ),

  createActivity: publicProcedure
    .input(CreateActivityInputSchema)
    .mutation(async ({ input }) => {
      const { tagIds, payments, ...data } = input;
      return prisma.record.create({
        data: {
          type: "ACTIVITY",
          title: data.title,
          body: data.body,
          parentId: data.parentId,
          startAt: new Date(data.startAt),
          endAt: data.endAt ? new Date(data.endAt) : undefined,
          dailyId: data.dailyId,
          location: data.location,
          recordTags: tagIds
            ? { create: tagIds.map((tagId) => ({ tagId })) }
            : undefined,
          payments: payments
            ? {
                create: payments.map((p) => ({
                  categoryId: p.categoryId,
                  amount: p.amount,
                  note: p.note,
                })),
              }
            : undefined,
        },
        include: recordInclude,
      });
    }),

  updateActivity: publicProcedure
    .input(UpdateActivityInputSchema)
    .mutation(async ({ input }) => {
      const { id, tagIds, payments, ...data } = input;

      const before = await prisma.record.findUniqueOrThrow({ where: { id } });

      if (tagIds !== undefined) {
        await prisma.recordTag.deleteMany({ where: { recordId: id } });
      }
      if (payments !== undefined) {
        await prisma.payment.deleteMany({ where: { recordId: id } });
      }

      const updated = await prisma.record.update({
        where: { id },
        data: {
          ...(data.title !== undefined ? { title: data.title } : {}),
          ...(data.body !== undefined ? { body: data.body } : {}),
          ...(data.parentId !== undefined ? { parentId: data.parentId } : {}),
          ...(data.startAt !== undefined ? { startAt: new Date(data.startAt) } : {}),
          ...(data.endAt !== undefined ? { endAt: data.endAt ? new Date(data.endAt) : null } : {}),
          ...(data.dailyId !== undefined ? { dailyId: data.dailyId } : {}),
          ...(data.location !== undefined ? { location: data.location } : {}),
          ...(tagIds !== undefined
            ? { recordTags: { create: tagIds.map((tagId) => ({ tagId })) } }
            : {}),
          ...(payments !== undefined
            ? {
                payments: {
                  create: payments.map((p) => ({
                    categoryId: p.categoryId,
                    amount: p.amount,
                    note: p.note,
                  })),
                },
              }
            : {}),
        },
        include: recordInclude,
      });

      // Trigger next daily creation if endAt was newly set
      if (
        updated.type === "ACTIVITY" &&
        !before.endAt &&
        updated.endAt &&
        updated.dailyId
      ) {
        // Check if it's a sleep activity - trigger next sleep
      }

      return updated;
    }),

  updateDailyActivity: publicProcedure
    .input(UpdateDailyActivityInputSchema)
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      const before = await prisma.record.findUniqueOrThrow({ where: { id } });

      const updated = await prisma.record.update({
        where: { id },
        data: {
          ...(data.body !== undefined ? { body: data.body } : {}),
          ...(data.startAt !== undefined ? { startAt: new Date(data.startAt) } : {}),
          ...(data.endAt !== undefined ? { endAt: data.endAt ? new Date(data.endAt) : null } : {}),
        },
        include: recordInclude,
      });

      if (!before.endAt && updated.endAt) {
        await ensureNextDailyCreated(id);
      }

      return updated;
    }),

  createProject: publicProcedure
    .input(CreateProjectInputSchema)
    .mutation(({ input }) =>
      prisma.record.create({
        data: {
          type: "PROJECT",
          title: input.title,
          body: input.body,
          parentId: input.parentId,
        },
        include: recordInclude,
      })
    ),

  updateProject: publicProcedure
    .input(UpdateProjectInputSchema)
    .mutation(({ input }) => {
      const { id, ...data } = input;
      return prisma.record.update({
        where: { id },
        data,
        include: recordInclude,
      });
    }),

  delete: publicProcedure
    .input(DeleteRecordInputSchema)
    .mutation(async ({ input }) => {
      await deleteRecord(input.id, input.childrenAction);
      return { success: true };
    }),
});
