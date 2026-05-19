import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

const isProd = process.env.NODE_ENV === "production";
const dbUrl = process.env.DATABASE_URL || (isProd ? "postgresql://localhost:5432/dummy" : "file:./dev.db");

let prismaInstance: PrismaClient;

if (dbUrl.startsWith("postgresql://") || dbUrl.startsWith("postgres://")) {
  // Production PostgreSQL setup: use pg driver adapter required in Prisma 7
  const { Pool } = require("pg");
  const { PrismaPg } = require("@prisma/adapter-pg");
  const pool = new Pool({ connectionString: dbUrl });
  const adapter = new PrismaPg(pool);
  prismaInstance = globalForPrisma.prisma || new PrismaClient({ adapter });
} else {
  // Development SQLite setup: use better-sqlite3 driver adapter
  const { PrismaBetterSqlite3 } = require("@prisma/adapter-better-sqlite3");
  const dbPath = dbUrl.replace(/^file:/, "");
  const adapter = new PrismaBetterSqlite3({ url: dbPath });
  prismaInstance = globalForPrisma.prisma || new PrismaClient({ adapter });
}

export const prisma = prismaInstance;

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
