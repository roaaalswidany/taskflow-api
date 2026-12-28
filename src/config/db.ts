import { readFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { env } from "./env.js";

const databaseUrl = new URL(env.DATABASE_URL);

databaseUrl.searchParams.delete("sslmode");
databaseUrl.searchParams.delete("sslrootcert");

const isProduction = process.env.NODE_ENV === "production";

const adapter = new PrismaPg({
  connectionString: databaseUrl.toString(),
  ...(isProduction && {
    ssl: {
      ca: readFileSync(
        new URL("../../certs/ca.pem", import.meta.url),
        "utf8",
      ),
      rejectUnauthorized: true,
    },
  }),
});

export const prisma = new PrismaClient({ adapter });