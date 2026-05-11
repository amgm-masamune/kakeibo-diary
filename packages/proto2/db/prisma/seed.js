// Plain JS seed to avoid tsx/Prisma 6 ESM resolution issues
const { PrismaClient } = require("../.env" ? require("../node_modules/@prisma/client/index.js") : require("../.prisma/client"));

async function main() {
  const prisma = new PrismaClient();
  try {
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
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
