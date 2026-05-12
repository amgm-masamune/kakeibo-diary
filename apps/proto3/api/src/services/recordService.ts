import type { PrismaClient } from "@kakeibo/proto1-db";
import { TRPCError } from "@trpc/server";
import { onDailyClosed } from "./dailyService";

/** Walk parents recursively and return the first DAILY_ACTIVITY ancestor's id (if any). */
export async function resolveDailyIdByParent(
  prisma: PrismaClient,
  parentId: string | null | undefined,
): Promise<string | null> {
  if (!parentId) return null;
  let cursor: string | null = parentId;
  const seen = new Set<string>();
  while (cursor && !seen.has(cursor)) {
    seen.add(cursor);
    const rec: { id: string; type: string; parentId: string | null; dailyId: string | null } | null =
      await prisma.record.findUnique({
        where: { id: cursor },
        select: { id: true, type: true, parentId: true, dailyId: true },
      });
    if (!rec) return null;
    if (rec.type === "DAILY_ACTIVITY") return rec.id;
    if (rec.dailyId) return rec.dailyId;
    cursor = rec.parentId;
  }
  return null;
}

/** Check that setting parentId on recordId does not create a cycle. */
export async function assertNoCycle(
  prisma: PrismaClient,
  recordId: string,
  newParentId: string | null | undefined,
) {
  if (!newParentId) return;
  if (newParentId === recordId) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "親レコードに自分自身を指定することはできません",
    });
  }
  let cursor: string | null = newParentId;
  const seen = new Set<string>();
  while (cursor && !seen.has(cursor)) {
    if (cursor === recordId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "親子関係に循環が発生します",
      });
    }
    seen.add(cursor);
    const rec: { parentId: string | null } | null = await prisma.record.findUnique({
      where: { id: cursor },
      select: { parentId: true },
    });
    cursor = rec?.parentId ?? null;
  }
}

export const RECORD_INCLUDE = {
  recordTags: { include: { tag: true } },
  payments: true,
} as const;

/** After an update that may change parent/dailyId, recompute dailyId for self (if activity-like). */
export async function maybeUpdateOwnDailyId(
  prisma: PrismaClient,
  recordId: string,
) {
  const r = await prisma.record.findUnique({
    where: { id: recordId },
    select: { id: true, type: true, parentId: true },
  });
  if (!r) return;
  if (r.type === "PROJECT" || r.type === "DAILY_ACTIVITY") return;
  const dailyId = await resolveDailyIdByParent(prisma, r.parentId);
  await prisma.record.update({
    where: { id: recordId },
    data: { dailyId },
  });
}

/**
 * Recursively compute the payment total for a record.
 * Self-direct-payments take precedence over descendant aggregation (FR-P-02).
 */
export async function computeTotalPayment(
  prisma: PrismaClient,
  recordId: string,
): Promise<number> {
  const record = await prisma.record.findUnique({
    where: { id: recordId },
    include: { payments: true, children: { select: { id: true } } },
  });
  if (!record) return 0;
  if (record.payments.length > 0) {
    return record.payments.reduce((s, p) => s + p.amount, 0);
  }
  let sum = 0;
  for (const c of record.children) {
    sum += await computeTotalPayment(prisma, c.id);
  }
  return sum;
}

/**
 * After updating a record, detect if a DAILY_ACTIVITY transitioned endAt null→value
 * and trigger the next-day auto-generation.
 */
export async function maybeTriggerDailyChain(
  prisma: PrismaClient,
  before: { id: string; type: string; endAt: Date | null },
  after: { id: string; type: string; endAt: Date | null },
) {
  if (before.type !== "DAILY_ACTIVITY") return;
  if (after.type !== "DAILY_ACTIVITY") return;
  if (before.endAt == null && after.endAt != null) {
    await onDailyClosed(prisma, { id: after.id, endAt: after.endAt });
  }
}
