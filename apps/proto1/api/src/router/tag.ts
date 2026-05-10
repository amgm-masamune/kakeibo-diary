import { z } from "zod";
import { router, publicProcedure } from "../trpc";
import { prisma } from "@kakeibo/proto1-db";
import { CreateTagSchema } from "@kakeibo/proto1-domain";

export const tagRouter = router({
  list: publicProcedure.query(async () => {
    return prisma.tag.findMany({ orderBy: { name: "asc" } });
  }),

  create: publicProcedure.input(CreateTagSchema).mutation(async ({ input }) => {
    return prisma.tag.create({ data: input });
  }),

  delete: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      const tag = await prisma.tag.findUniqueOrThrow({ where: { id: input.id } });
      if (!tag.isDeletable) throw new Error("こ�Eタグは削除できません");
      return prisma.tag.delete({ where: { id: input.id } });
    }),
});

