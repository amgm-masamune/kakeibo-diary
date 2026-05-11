import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";
import { prisma } from "@kakeibo/proto2-db";
import { CreateSavedFilterSchema } from "@kakeibo/proto2-domain";

export const filterRouter = router({
  list: publicProcedure.query(() =>
    prisma.savedFilter.findMany({ orderBy: { name: "asc" } })
  ),

  create: publicProcedure.input(CreateSavedFilterSchema).mutation(({ input }) =>
    prisma.savedFilter.create({
      data: {
        name: input.name,
        conditions: input.conditions,
      },
    })
  ),

  delete: publicProcedure.input(z.object({ id: z.string() })).mutation(({ input }) =>
    prisma.savedFilter.delete({ where: { id: input.id } })
  ),
});
