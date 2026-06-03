import { PrismaClient } from "@prisma/client";
import { initGlobalLogging } from "./logger";
import bcrypt from "bcryptjs";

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
  try {
    const adminPhone = "842217064";
    
    // Check if the admin user already exists
    const existing = await prismaInstance.user.findUnique({
      where: { phone: adminPhone }
    });

    if (!existing) {
      // Only hash password when creating the admin user
      const hashedPassword = await bcrypt.hash("admin", 10);
      try {
        await prismaInstance.user.create({
          data: {
            phone: adminPhone,
            password: hashedPassword,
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
      // Ensure existing admin user has the correct role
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


