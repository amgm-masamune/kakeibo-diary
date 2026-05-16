import {
  createSavedFilterInputSchema,
  updateSavedFilterInputSchema,
} from "@kakeibo/proto3-domain";
import { z } from "zod";
import { publicProcedure, router } from "../trpc";

export const filterRouter = router({
  list: publicProcedure.query(({ ctx }) =>
    ctx.prisma.savedFilter.findMany({ orderBy: { createdAt: "asc" } }),
  ),

  create: publicProcedure
    .input(createSavedFilterInputSchema)
    .mutation(({ ctx, input }) =>
      ctx.prisma.savedFilter.create({
        data: {
          name: input.name,
          conditions: input.conditions,
        },
      }),
    ),

  update: publicProcedure
    .input(updateSavedFilterInputSchema)
    .mutation(({ ctx, input }) =>
      ctx.prisma.savedFilter.update({
        where: { id: input.id },
        data: {
          name: input.name ?? undefined,
          conditions: input.conditions ?? undefined,
        },
      }),
    ),

  delete: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.savedFilter.delete({ where: { id: input.id } });
      return { ok: true };
    }),
});
