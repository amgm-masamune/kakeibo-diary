import {
  createRecordInputSchema,
  updateRecordInputSchema,
  RecordType,
  SYSTEM_TAG_NAMES,
} from "@kakeibo/proto1-domain";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { publicProcedure, router } from "../trpc";
import {
  assertNoCycle,
  computeTotalPayment,
  maybeTriggerDailyChain,
  resolveDailyIdByParent,
  RECORD_INCLUDE,
} from "../services/recordService";

export const recordRouter = router({
  /** List records (filterable). Returns flat list with relations. */
  list: publicProcedure
    .input(
      z
        .object({
          tagIds: z.array(z.string()).optional(),
          excludeTagIds: z.array(z.string()).optional(),
          parentId: z.string().optional().nullable(),
          types: z
            .array(
              z.enum([
                "PROJECT",
                "ACTIVITY",
                "DAILY_ACTIVITY",
                "MONTHLY_ACTIVITY",
                "YEARLY_ACTIVITY",
              ]),
            )
            .optional(),
          search: z.string().optional(),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const where: Record<string, unknown> = {};
      if (input?.parentId !== undefined) where.parentId = input.parentId;
      if (input?.types && input.types.length > 0) where.type = { in: input.types };
      if (input?.search) where.title = { contains: input.search, mode: "insensitive" };

      // tag include/exclude
      const and: Record<string, unknown>[] = [];
      if (input?.tagIds && input.tagIds.length > 0) {
        and.push({ recordTags: { some: { tagId: { in: input.tagIds } } } });
      }
      if (input?.excludeTagIds && input.excludeTagIds.length > 0) {
        and.push({
          NOT: { recordTags: { some: { tagId: { in: input.excludeTagIds } } } },
        });
      }
      if (and.length > 0) where.AND = and;

      return ctx.prisma.record.findMany({
        where,
        include: RECORD_INCLUDE,
        orderBy: [{ type: "asc" }, { startAt: "asc" }, { createdAt: "desc" }],
        take: 500,
      });
    }),

  /** Hierarchical search for parent picker. */
  search: publicProcedure
    .input(z.object({ q: z.string().optional() }))
    .query(({ ctx, input }) =>
      ctx.prisma.record.findMany({
        where: input.q
          ? { title: { contains: input.q, mode: "insensitive" } }
          : undefined,
        orderBy: { updatedAt: "desc" },
        take: 30,
        select: { id: true, title: true, type: true },
      }),
    ),

  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const record = await ctx.prisma.record.findUnique({
        where: { id: input.id },
        include: {
          ...RECORD_INCLUDE,
          parent: { select: { id: true, title: true, type: true } },
          children: {
            include: RECORD_INCLUDE,
            orderBy: [{ startAt: "asc" }, { createdAt: "asc" }],
          },
        },
      });
      if (!record) throw new TRPCError({ code: "NOT_FOUND" });
      const totalPayment = await computeTotalPayment(ctx.prisma, record.id);
      return { ...record, totalPayment };
    }),

  create: publicProcedure
    .input(createRecordInputSchema)
    .mutation(async ({ ctx, input }) => {
      if (input.parentId) {
        const parent = await ctx.prisma.record.findUnique({
          where: { id: input.parentId },
          select: { id: true },
        });
        if (!parent)
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "親レコードが見つかりません",
          });
      }

      const dailyId =
        input.type === RecordType.PROJECT || input.type === RecordType.DAILY_ACTIVITY
          ? null
          : await resolveDailyIdByParent(ctx.prisma, input.parentId);

      // Ensure required system tags on special types.
      let tagIds = input.tagIds ?? [];
      const requiredTagName: string | null =
        input.type === RecordType.DAILY_ACTIVITY
          ? SYSTEM_TAG_NAMES.DAILY
          : input.type === RecordType.MONTHLY_ACTIVITY
            ? SYSTEM_TAG_NAMES.MONTHLY
            : input.type === RecordType.YEARLY_ACTIVITY
              ? SYSTEM_TAG_NAMES.YEARLY
              : null;
      if (requiredTagName) {
        const tag = await ctx.prisma.tag.findUnique({ where: { name: requiredTagName } });
        if (tag && !tagIds.includes(tag.id)) tagIds = [...tagIds, tag.id];
      }

      return ctx.prisma.record.create({
        data: {
          type: input.type,
          title: input.title,
          body: input.body ?? null,
          isPrimary: input.isPrimary ?? true,
          parentId: input.parentId ?? null,
          startAt: input.startAt ? new Date(input.startAt) : null,
          endAt: input.endAt ? new Date(input.endAt) : null,
          dailyId,
          recordTags:
            tagIds.length > 0
              ? { create: tagIds.map((tagId) => ({ tagId })) }
              : undefined,
        },
        include: RECORD_INCLUDE,
      });
    }),

  update: publicProcedure
    .input(updateRecordInputSchema)
    .mutation(async ({ ctx, input }) => {
      const before = await ctx.prisma.record.findUnique({
        where: { id: input.id },
      });
      if (!before) throw new TRPCError({ code: "NOT_FOUND" });

      if (input.parentId !== undefined) {
        await assertNoCycle(ctx.prisma, input.id, input.parentId);
      }

      // Determine new parent & dailyId
      const nextParentId =
        input.parentId === undefined ? before.parentId : input.parentId ?? null;
      const dailyId =
        before.type === "PROJECT" || before.type === "DAILY_ACTIVITY"
          ? before.dailyId
          : await resolveDailyIdByParent(ctx.prisma, nextParentId);

      const updated = await ctx.prisma.$transaction(async (tx) => {
        if (input.tagIds) {
          await tx.recordTag.deleteMany({ where: { recordId: input.id } });
          if (input.tagIds.length > 0) {
            await tx.recordTag.createMany({
              data: input.tagIds.map((tagId) => ({ recordId: input.id, tagId })),
            });
          }
        }
        return tx.record.update({
          where: { id: input.id },
          data: {
            title: input.title ?? undefined,
            body: input.body === undefined ? undefined : input.body,
            isPrimary: input.isPrimary ?? undefined,
            parentId: input.parentId === undefined ? undefined : input.parentId ?? null,
            startAt:
              input.startAt === undefined
                ? undefined
                : input.startAt
                  ? new Date(input.startAt)
                  : null,
            endAt:
              input.endAt === undefined
                ? undefined
                : input.endAt
                  ? new Date(input.endAt)
                  : null,
            dailyId,
          },
          include: RECORD_INCLUDE,
        });
      });

      // Trigger daily chain auto-generation
      await maybeTriggerDailyChain(
        ctx.prisma,
        { id: before.id, type: before.type, endAt: before.endAt },
        { id: updated.id, type: updated.type, endAt: updated.endAt },
      );

      return updated;
    }),

  delete: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // detach children (set parentId to null) to avoid cascade losses
      await ctx.prisma.$transaction(async (tx) => {
        await tx.record.updateMany({
          where: { parentId: input.id },
          data: { parentId: null },
        });
        await tx.record.delete({ where: { id: input.id } });
      });
      return { ok: true };
    }),
});
