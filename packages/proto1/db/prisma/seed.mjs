import pkg from "@prisma/client";
const { PrismaClient } = pkg;

const prisma = new PrismaClient();

const systemTags = [
  { name: "デイリー", isSystemDefined: true, isDeletable: false },
  { name: "睡眠", isSystemDefined: true, isDeletable: false },
  { name: "支払い", isSystemDefined: true, isDeletable: false },
  { name: "食事", isSystemDefined: true, isDeletable: true },
  { name: "移動", isSystemDefined: true, isDeletable: true },
];

async function main() {
  console.log("Seeding system tags...");
  for (const tag of systemTags) {
    await prisma.tag.upsert({
      where: { name: tag.name },
      update: {},
      create: tag,
    });
  }
  console.log("Seed complete.");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
