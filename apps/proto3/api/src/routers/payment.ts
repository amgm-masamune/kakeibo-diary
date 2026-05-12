import {
  createPaymentInputSchema,
  updatePaymentInputSchema,
} from "@kakeibo/proto1-domain";
import { z } from "zod";
import { publicProcedure, router } from "../trpc";

export const paymentRouter = router({
  listByRecord: publicProcedure
    .input(z.object({ recordId: z.string() }))
    .query(({ ctx, input }) =>
      ctx.prisma.payment.findMany({
        where: { recordId: input.recordId },
        orderBy: { createdAt: "asc" },
      }),
    ),

  create: publicProcedure
    .input(createPaymentInputSchema)
    .mutation(({ ctx, input }) =>
      ctx.prisma.payment.create({
        data: {
          recordId: input.recordId,
          category: input.category,
          amount: input.amount,
          note: input.note ?? null,
        },
      }),
    ),

  update: publicProcedure
    .input(updatePaymentInputSchema)
    .mutation(({ ctx, input }) =>
      ctx.prisma.payment.update({
        where: { id: input.id },
        data: {
          category: input.category ?? undefined,
          amount: input.amount ?? undefined,
          note: input.note === undefined ? undefined : input.note,
        },
      }),
    ),

  delete: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.payment.delete({ where: { id: input.id } });
      return { ok: true };
    }),
});
