import {
  createTagInputSchema,
  updateTagInputSchema,
} from "@kakeibo/proto3-domain";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { publicProcedure, router } from "../trpc";

export const tagRouter = router({
  list: publicProcedure.query(({ ctx }) =>
    ctx.prisma.tag.findMany({ orderBy: [{ isSystemDefined: "desc" }, { name: "asc" }] }),
  ),

  create: publicProcedure
    .input(createTagInputSchema)
    .mutation(({ ctx, input }) =>
      ctx.prisma.tag.create({
        data: {
          name: input.name,
          color: input.color ?? null,
          isSystemDefined: false,
          isDeletable: true,
        },
      }),
    ),

  update: publicProcedure
    .input(updateTagInputSchema)
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.tag.update({
        where: { id: input.id },
        data: {
          name: input.name ?? undefined,
          color: input.color === undefined ? undefined : input.color,
        },
      });
    }),

  delete: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const tag = await ctx.prisma.tag.findUnique({ where: { id: input.id } });
      if (!tag) throw new TRPCError({ code: "NOT_FOUND" });
      if (!tag.isDeletable) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `タグ「${tag.name}」は削除できません`,
        });
      }
      await ctx.prisma.tag.delete({ where: { id: input.id } });
      return { ok: true };
    }),
});
