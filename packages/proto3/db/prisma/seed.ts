import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SYSTEM_TAGS: Array<{
  name: string;
  isDeletable: boolean;
  color?: string;
}> = [
  { name: "デイリー", isDeletable: false, color: "#6366f1" },
  { name: "マンスリー", isDeletable: false, color: "#8b5cf6" },
  { name: "年間", isDeletable: false, color: "#a855f7" },
  { name: "睡眠", isDeletable: false, color: "#475569" },
  { name: "支払い", isDeletable: false, color: "#f59e0b" },
  { name: "食事", isDeletable: true, color: "#10b981" },
  { name: "移動", isDeletable: true, color: "#0ea5e9" },
];

async function main() {
  for (const t of SYSTEM_TAGS) {
    await prisma.tag.upsert({
      where: { name: t.name },
      update: {
        isSystemDefined: true,
        isDeletable: t.isDeletable,
        color: t.color ?? null,
      },
      create: {
        name: t.name,
        isSystemDefined: true,
        isDeletable: t.isDeletable,
        color: t.color ?? null,
      },
    });
  }
  console.log("Seeded system tags.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
