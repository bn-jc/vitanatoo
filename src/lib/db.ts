import { PrismaClient } from "@prisma/client";
import { initGlobalLogging } from "./logger";

// Initialize global logging interceptors to write all console errors/warnings to app.log inside the docker container
initGlobalLogging();

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

const dbUrl = process.env.DATABASE_URL || "file:./dev.db";

let prismaInstance: PrismaClient;

/* eslint-disable @typescript-eslint/no-require-imports */
if (dbUrl.startsWith("postgresql://") || dbUrl.startsWith("postgres://")) {
  // Production PostgreSQL setup: use pg driver adapter required in Prisma 7
  const { Pool } = require("pg");
  const { PrismaPg } = require("@prisma/adapter-pg");
  const pool = new Pool({ connectionString: dbUrl });
  pool.on("error", (err: any) => {
    console.error("PostgreSQL connection pool error:", err);
  });
  const adapter = new PrismaPg(pool);
  prismaInstance = globalForPrisma.prisma || new PrismaClient({ adapter });
} else {
  // Development SQLite setup: use better-sqlite3 driver adapter
  const { PrismaBetterSqlite3 } = require("@prisma/adapter-better-sqlite3");
  const dbPath = dbUrl.replace(/^file:/, "");
  const adapter = new PrismaBetterSqlite3({ url: dbPath });
  prismaInstance = globalForPrisma.prisma || new PrismaClient({ adapter });
}
/* eslint-enable @typescript-eslint/no-require-imports */

export const prisma = prismaInstance;

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

async function ensureAdminCreated() {
  if (process.env.IS_BUILD === "true" || process.env.NEXT_PHASE === "phase-production-build" || dbUrl.includes("dummy")) {
    // Skip database seeding during Next.js build time
    return;
  }

  const adminPhone = process.env.ADMIN_PHONE;
  if (!adminPhone) {
    // No admin phone configured — skip seeding (safe for CI / environments that don't need it)
    return;
  }

  try {
    const existing = await prismaInstance.user.findUnique({
      where: { phone: adminPhone }
    });

    if (!existing) {
      try {
        await prismaInstance.user.create({
          data: {
            phone: adminPhone,
            name: "Administrador Vitana",
            role: "ADMIN"
          }
        });
      } catch (createErr: any) {
        if (createErr.code !== "P2002") {
          throw createErr;
        }
      }
    } else if (existing.role !== "ADMIN") {
      // Ensure existing user has the correct role
      await prismaInstance.user.update({
        where: { phone: adminPhone },
        data: { role: "ADMIN" }
      });
    }
  } catch (err) {
    console.error("Failed to seed default admin user:", err);
  }
}

// Execute background database seeding
ensureAdminCreated();


