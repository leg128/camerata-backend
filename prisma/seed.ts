import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/crypto";
import { env } from "../src/config/env";

const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.upsert({
    where: { email: env.seedAdminEmail },
    update: {},
    create: {
      email: env.seedAdminEmail,
      name: "Administrador Camerata",
      role: "ADMIN",
      passwordHash: await hashPassword(env.seedAdminPassword),
      active: true,
    },
  });
  console.log("Admin:", admin.email);

  // sample vendor & door
  await prisma.user.upsert({
    where: { email: "vendedor@cameratastradivari.org" },
    update: {},
    create: {
      email: "vendedor@cameratastradivari.org",
      name: "Vendedor Demo",
      role: "VENDEDOR",
      passwordHash: await hashPassword("Vendedor1234!"),
      active: true,
    },
  });
  await prisma.user.upsert({
    where: { email: "puerta@cameratastradivari.org" },
    update: {},
    create: {
      email: "puerta@cameratastradivari.org",
      name: "Puerta Demo",
      role: "PUERTA",
      passwordHash: await hashPassword("Puerta1234!"),
      active: true,
    },
  });

  const existing = await prisma.event.findFirst({ where: { name: "Concierto Inaugural" } });
  if (!existing) {
    await prisma.event.create({
      data: {
        name: "Concierto Inaugural",
        description: "Apertura de temporada de la Camerata Stradivari",
        eventDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        price: 5000,
        capacity: 200,
        status: "ACTIVE",
      },
    });
  }
  console.log("Seed done");
}

main().finally(() => prisma.$disconnect());