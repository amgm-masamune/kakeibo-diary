import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";
import { prisma } from "@kakeibo/proto2-db";
import { CreateTagSchema, UpdateTagSchema } from "@kakeibo/proto2-domain";

export const tagRouter = router({
  list: publicProcedure.query(() =>
    prisma.tag.findMany({ orderBy: { name: "asc" } })
  ),

  create: publicProcedure.input(CreateTagSchema).mutation(({ input }) =>
    prisma.tag.create({
      data: {
        name: input.name,
        color: input.color,
        isSystemDefined: false,
        isDeletable: true,
      },
    })
  ),

  update: publicProcedure.input(UpdateTagSchema).mutation(({ input }) => {
    const { id, ...data } = input;
    return prisma.tag.update({ where: { id }, data });
  }),

  delete: publicProcedure.input(z.object({ id: z.string() })).mutation(async ({ input }) => {
    const tag = await prisma.tag.findUniqueOrThrow({ where: { id: input.id } });
    if (!tag.isDeletable) throw new Error("このタグは削除できません");
    await prisma.recordTag.deleteMany({ where: { tagId: input.id } });
    return prisma.tag.delete({ where: { id: input.id } });
  }),
});
