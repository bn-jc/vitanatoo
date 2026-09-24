import { PrismaClient } from "@prisma/client";
import { initGlobalLogging } from "./logger";
import { isMarketingInstance } from "./instance-mode";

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
  pool.on("error", (err: Error) => {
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

/**
 * One-time bootstrap for the single owner account. There is no signup
 * flow — the owner sets `OWNER_PHONE` / `OWNER_PASSWORD` (and optionally
 * `OWNER_NAME` / `OWNER_EMAIL`) in `.env` before first run, and this
 * creates that account on boot if no user exists yet. It never runs again
 * once a user exists, so it won't clobber a password the owner later
 * changes through the app itself — remove the env vars after first login
 * if you'd rather they not sit in `.env`.
 */
async function ensureOwnerCreated() {
  const phone = process.env.OWNER_PHONE;
  const password = process.env.OWNER_PASSWORD;
  if (!phone || !password) return;

  try {
    const existingCount = await prisma.user.count();
    if (existingCount > 0) return;

    const bcrypt = await import("bcryptjs");
    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        phone,
        password: hashedPassword,
        name: process.env.OWNER_NAME || null,
        email: process.env.OWNER_EMAIL || null,
      },
    });
  } catch (error) {
    console.error("Failed to bootstrap the owner account from OWNER_PHONE/OWNER_PASSWORD:", error);
  }
}

/**
 * Backfills `slug` for any invitation created before invitation slugs
 * existed (or left null by any other path). Runs on every boot but is a
 * no-op once every invitation has one — an invitation's slug is the first
 * path segment of every guest link (`/{eventSlug}/{guestSlug}`), so an
 * invitation without one would be unreachable.
 */
async function ensureInvitationSlugsBackfilled() {
  try {
    const invitationsMissingSlug = await prisma.invitation.findMany({
      where: { slug: null },
      select: { id: true, title: true, brideName: true, groomName: true },
    });
    if (invitationsMissingSlug.length === 0) return;

    const { slugifyName, RESERVED_SLUGS } = await import("./slug");
    const invitationsWithSlug = await prisma.invitation.findMany({
      where: { slug: { not: null } },
      select: { slug: true },
    });
    const taken = new Set(invitationsWithSlug.map((i: { slug: string | null }) => i.slug as string));

    for (const inv of invitationsMissingSlug) {
      const name = inv.title || `${inv.brideName}-${inv.groomName}`;
      const base = slugifyName(name, "convite");
      let candidate = base;
      let suffix = 1;
      while (RESERVED_SLUGS.has(candidate) || taken.has(candidate)) {
        suffix += 1;
        candidate = `${base}-${suffix}`;
      }
      taken.add(candidate);
      await prisma.invitation.update({ where: { id: inv.id }, data: { slug: candidate } });
    }
  } catch (error) {
    console.error("Failed to backfill missing invitation slugs:", error);
  }
}

/**
 * Backfills `slug` for any guest created before guest slugs existed (or
 * left null by any other path). Runs on every boot but is a no-op once
 * every guest has one — guest-facing invite URLs are
 * `/{eventSlug}/{guestSlug}`, so a guest without one would be unreachable.
 * Uniqueness is scoped per invitation (`@@unique([invitationId, slug])`),
 * so the taken-slug tracking below is too.
 */
async function ensureGuestSlugsBackfilled() {
  try {
    const guestsMissingSlug = await prisma.guest.findMany({
      where: { slug: null },
      select: { id: true, name: true, invitationId: true },
    });
    if (guestsMissingSlug.length === 0) return;

    const { slugifyName, GUEST_RESERVED_SLUGS } = await import("./slug");
    const guestsWithSlug = await prisma.guest.findMany({
      where: { slug: { not: null } },
      select: { slug: true, invitationId: true },
    });
    const takenByInvitation = new Map<string, Set<string>>();
    for (const g of guestsWithSlug) {
      const set = takenByInvitation.get(g.invitationId) ?? new Set<string>();
      set.add(g.slug as string);
      takenByInvitation.set(g.invitationId, set);
    }

    for (const guest of guestsMissingSlug) {
      const taken = takenByInvitation.get(guest.invitationId) ?? new Set<string>();
      const base = slugifyName(guest.name);
      let candidate = base;
      let suffix = 1;
      while (GUEST_RESERVED_SLUGS.has(candidate) || taken.has(candidate)) {
        suffix += 1;
        candidate = `${base}-${suffix}`;
      }
      taken.add(candidate);
      takenByInvitation.set(guest.invitationId, taken);
      await prisma.guest.update({ where: { id: guest.id }, data: { slug: candidate } });
    }
  } catch (error) {
    console.error("Failed to backfill missing guest slugs:", error);
  }
}

// The marketing instance (vitana.rsvp) has no database at all — see
// src/lib/instance-mode.ts. Next preloads every route module at startup, so
// this file still gets imported there; don't let that fire boot-time queries.
if (!isMarketingInstance()) {
  ensureOwnerCreated();
  ensureInvitationSlugsBackfilled();
  ensureGuestSlugsBackfilled();
}

