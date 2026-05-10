import { z } from "zod";
import { router, publicProcedure } from "../trpc";
import { prisma } from "@kakeibo/proto1-db";
import { CreateSavedFilterInputSchema } from "@kakeibo/proto1-domain";

export const filterRouter = router({
  list: publicProcedure.query(async () => {
    return prisma.savedFilter.findMany({ orderBy: { name: "asc" } });
  }),

  create: publicProcedure
    .input(CreateSavedFilterInputSchema)
    .mutation(async ({ input }) => {
      return prisma.savedFilter.create({
        data: { name: input.name, conditions: input.conditions },
      });
    }),

  delete: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      return prisma.savedFilter.delete({ where: { id: input.id } });
    }),
});

