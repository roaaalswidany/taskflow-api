import { beforeEach, afterAll } from "vitest";
import { prisma } from "../src/config/db.js";

// حماية تمنع تشغيل الاختبارات على قاعدة التطوير
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is missing");
}

const databaseName = new URL(databaseUrl).pathname.replace("/", "");

if (databaseName !== "taskflow_test") {
  throw new Error(
    `Tests can only run on taskflow_test. Current database: ${databaseName}`,
  );
}

beforeEach(async () => {
  await prisma.task.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});