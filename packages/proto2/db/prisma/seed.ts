import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // System tags
  const systemTags = [
    { name: "デイリー", isSystemDefined: true, isDeletable: false },
    { name: "睡眠", isSystemDefined: true, isDeletable: false },
    { name: "支払い", isSystemDefined: true, isDeletable: false },
    { name: "食事", isSystemDefined: true, isDeletable: true },
    { name: "移動", isSystemDefined: true, isDeletable: true },
  ];

  for (const tag of systemTags) {
    await prisma.tag.upsert({
      where: { name: tag.name },
      update: {},
      create: tag,
    });
  }

  // Default payment categories
  const categories = [
    { name: "食費", isSystemDefined: true, isDeletable: true },
    { name: "交通費", isSystemDefined: true, isDeletable: true },
    { name: "生活費", isSystemDefined: true, isDeletable: true },
    { name: "娯楽費", isSystemDefined: true, isDeletable: true },
    { name: "その他", isSystemDefined: true, isDeletable: false },
  ];

  for (const cat of categories) {
    await prisma.paymentCategory.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    });
  }

  console.log("Seed completed.");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
