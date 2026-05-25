import { PrismaClient } from "@prisma/client";
import { initGlobalLogging } from "./logger";

// Initialize global logging interceptors to write all console errors/warnings to app.log inside the docker container
initGlobalLogging();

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

async function ensureAdminCreated() {
  try {
    const adminPhone = "842217064";
    const bcrypt = require("bcryptjs");
    const hashedPassword = await bcrypt.hash("admin", 10);
    
    await prismaInstance.user.upsert({
      where: { phone: adminPhone },
      update: {
        password: hashedPassword,
        role: "ADMIN"
      },
      create: {
        phone: adminPhone,
        password: hashedPassword,
        name: "Administrador Vitana",
        role: "ADMIN"
      }
    });
    console.log("Default admin user (842217064) with password 'admin' ensured successfully!");
  } catch (err) {
    console.error("Failed to seed default admin user:", err);
  }
}

// Execute background database seeding
ensureAdminCreated();

