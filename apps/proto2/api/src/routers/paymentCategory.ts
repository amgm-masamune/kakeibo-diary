import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";
import { prisma } from "@kakeibo/proto2-db";
import {
  CreatePaymentCategorySchema,
  UpdatePaymentCategorySchema,
} from "@kakeibo/proto2-domain";

export const paymentCategoryRouter = router({
  list: publicProcedure.query(() =>
    prisma.paymentCategory.findMany({ orderBy: { name: "asc" } })
  ),

  create: publicProcedure.input(CreatePaymentCategorySchema).mutation(({ input }) =>
    prisma.paymentCategory.create({
      data: {
        name: input.name,
        color: input.color,
        isSystemDefined: false,
        isDeletable: true,
      },
    })
  ),

  update: publicProcedure.input(UpdatePaymentCategorySchema).mutation(async ({ input }) => {
    const { id, ...data } = input;
    const cat = await prisma.paymentCategory.findUniqueOrThrow({ where: { id } });
    if (cat.isSystemDefined && data.name !== undefined) {
      // システム定義カテゴリは名前変更不可
      delete data.name;
    }
    return prisma.paymentCategory.update({ where: { id }, data });
  }),

  delete: publicProcedure.input(z.object({ id: z.string() })).mutation(async ({ input }) => {
    const cat = await prisma.paymentCategory.findUniqueOrThrow({ where: { id: input.id } });
    if (!cat.isDeletable) throw new Error("このカテゴリは削除できません");
    const other = await prisma.paymentCategory.findUniqueOrThrow({ where: { name: "その他" } });
    await prisma.payment.updateMany({
      where: { categoryId: input.id },
      data: { categoryId: other.id },
    });
    return prisma.paymentCategory.delete({ where: { id: input.id } });
  }),
});
