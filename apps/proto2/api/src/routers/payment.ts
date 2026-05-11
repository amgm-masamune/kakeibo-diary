import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";
import { prisma } from "@kakeibo/proto2-db";
import { PaymentSummaryInputSchema } from "@kakeibo/proto2-domain";
import { startOfDay, endOfDay, startOfMonth, endOfMonth, startOfYear, endOfYear, parseISO } from "date-fns";

function getPeriodRange(input: {
  periodType: "day" | "month" | "year" | "custom";
  date?: string;
  month?: string;
  year?: number;
  startDate?: string;
  endDate?: string;
}): { startAt: Date; endAt: Date } {
  switch (input.periodType) {
    case "day": {
      const d = input.date ? parseISO(input.date) : new Date();
      return { startAt: startOfDay(d), endAt: endOfDay(d) };
    }
    case "month": {
      const d = input.month ? parseISO(`${input.month}-01`) : new Date();
      return { startAt: startOfMonth(d), endAt: endOfMonth(d) };
    }
    case "year": {
      const d = input.year ? new Date(input.year, 0, 1) : new Date();
      return { startAt: startOfYear(d), endAt: endOfYear(d) };
    }
    case "custom": {
      const s = input.startDate ? parseISO(input.startDate) : startOfDay(new Date());
      const e = input.endDate ? parseISO(input.endDate) : endOfDay(new Date());
      return { startAt: startOfDay(s), endAt: endOfDay(e) };
    }
  }
}

export const paymentRouter = router({
  getSummaryByCategory: publicProcedure.input(PaymentSummaryInputSchema).query(async ({ input }) => {
    const { startAt, endAt } = getPeriodRange(input);
    const payments = await prisma.payment.findMany({
      where: {
        record: {
          OR: [
            { startAt: { gte: startAt, lte: endAt } },
            { type: { in: ["ACTIVITY", "DAILY_ACTIVITY"] } },
          ],
          startAt: { gte: startAt, lte: endAt },
        },
      },
      include: { category: true },
    });
    const map = new Map<string, { id: string; name: string; color: string | null; total: number }>();
    for (const p of payments) {
      const existing = map.get(p.categoryId);
      if (existing) {
        existing.total += p.amount;
      } else {
        map.set(p.categoryId, {
          id: p.category.id,
          name: p.category.name,
          color: p.category.color,
          total: p.amount,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }),

  getSummaryByProject: publicProcedure.input(PaymentSummaryInputSchema).query(async ({ input }) => {
    const { startAt, endAt } = getPeriodRange(input);
    const projects = await prisma.record.findMany({
      where: { type: "PROJECT" },
      select: { id: true, title: true },
    });
    const results: { id: string; title: string; total: number }[] = [];
    for (const project of projects) {
      // Get all descendant record IDs using recursive approach
      const allIds = await getDescendantIds(project.id);
      const agg = await prisma.payment.aggregate({
        where: {
          recordId: { in: allIds },
          record: { startAt: { gte: startAt, lte: endAt } },
        },
        _sum: { amount: true },
      });
      const total = agg._sum.amount ?? 0;
      if (total > 0) {
        results.push({ id: project.id, title: project.title, total });
      }
    }
    return results.sort((a, b) => b.total - a.total);
  }),

  listByPeriod: publicProcedure
    .input(
      PaymentSummaryInputSchema.extend({
        categoryId: z.string().optional(),
        projectId: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      const { startAt, endAt } = getPeriodRange(input);
      const whereRecord = {
        startAt: { gte: startAt, lte: endAt },
        ...(input.categoryId ? {} : {}),
      };
      const payments = await prisma.payment.findMany({
        where: {
          ...(input.categoryId ? { categoryId: input.categoryId } : {}),
          record: whereRecord,
        },
        include: {
          category: true,
          record: { select: { id: true, title: true, startAt: true } },
        },
        orderBy: { record: { startAt: "asc" } },
      });
      return payments;
    }),

  totalForPeriod: publicProcedure.input(PaymentSummaryInputSchema).query(async ({ input }) => {
    const { startAt, endAt } = getPeriodRange(input);
    const agg = await prisma.payment.aggregate({
      where: {
        record: { startAt: { gte: startAt, lte: endAt } },
      },
      _sum: { amount: true },
    });
    return agg._sum.amount ?? 0;
  }),
});

async function getDescendantIds(rootId: string): Promise<string[]> {
  const ids: string[] = [rootId];
  const children = await prisma.record.findMany({
    where: { parentId: rootId },
    select: { id: true },
  });
  for (const child of children) {
    const childIds = await getDescendantIds(child.id);
    ids.push(...childIds);
  }
  return ids;
}
