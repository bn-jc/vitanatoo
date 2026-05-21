#!/usr/bin/env node
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const dbUrl = process.env.DATABASE_URL || "file:./prisma/dev.db";
const adminPhone = "842217064";

let prisma;

if (dbUrl.startsWith("postgresql://") || dbUrl.startsWith("postgres://")) {
  const { Pool } = require("pg");
  const { PrismaPg } = require("@prisma/adapter-pg");
  const pool = new Pool({ connectionString: dbUrl });
  const adapter = new PrismaPg(pool);
  prisma = new PrismaClient({ adapter });
} else {
  const { PrismaBetterSqlite3 } = require("@prisma/adapter-better-sqlite3");
  const dbPath = dbUrl.replace(/^file:/, "");
  const adapter = new PrismaBetterSqlite3({ url: dbPath });
  prisma = new PrismaClient({ adapter });
}

async function main() {
  console.log(`Promoting user with phone ${adminPhone} to ADMIN...`);
  
  try {
    const user = await prisma.user.findUnique({
      where: { phone: adminPhone }
    });

    if (!user) {
      console.log(`User ${adminPhone} not found. Creating a new ADMIN user with default password 'admin'...`);
      const bcrypt = require("bcryptjs");
      const hashedPassword = await bcrypt.hash("admin", 10);
      
      const newUser = await prisma.user.create({
        data: {
          phone: adminPhone,
          password: hashedPassword,
          name: "Administrador Vitana",
          role: "ADMIN"
        }
      });
      console.log(`Created new ADMIN user:`, newUser.phone);
    } else {
      const updatedUser = await prisma.user.update({
        where: { phone: adminPhone },
        data: { role: "ADMIN" }
      });
      console.log(`Promoted existing user ${adminPhone} to ADMIN successfully!`);
    }
  } catch (error) {
    console.error("Error promoting user:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
