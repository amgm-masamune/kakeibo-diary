import { prisma } from "@kakeibo/proto2-db";

export async function deleteRecord(
  id: string,
  childrenAction: "CASCADE" | "ORPHAN"
): Promise<void> {
  const record = await prisma.record.findUniqueOrThrow({
    where: { id },
    include: { children: true },
  });

  if (
    record.type === "DAILY_ACTIVITY" ||
    record.type === "MONTHLY_ACTIVITY" ||
    record.type === "YEARLY_ACTIVITY"
  ) {
    throw new Error("このレコードは削除できません");
  }

  if (record.children.length > 0) {
    if (childrenAction === "ORPHAN") {
      await prisma.record.updateMany({
        where: { parentId: id },
        data: { parentId: null },
      });
    }
    // CASCADE: Prisma handles via onDelete or we delete recursively
  }

  await prisma.record.delete({ where: { id } });
}
