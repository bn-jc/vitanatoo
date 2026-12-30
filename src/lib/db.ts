import { PrismaClient } from "@prisma/client";
import { initGlobalLogging } from "./logger";
import { isMarketingInstance, isPlatformInstance } from "./instance-mode";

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
  // The shared app has a customer per account, each with a handle, created
  // through POST /api/admin/customers: no account from the environment.
  if (isPlatformInstance()) return;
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
 * Like every guest link, these get a random code on the end (see
 * generateUniqueGuestSlug()).
 */
async function ensureGuestSlugsBackfilled() {
  try {
    const guestsMissingSlug = await prisma.guest.findMany({
      where: { slug: null },
      select: { id: true, name: true, invitationId: true },
    });
    if (guestsMissingSlug.length === 0) return;

    const { generateUniqueGuestSlug } = await import("./guests/generateGuestSlug");
    for (const guest of guestsMissingSlug) {
      const slug = await generateUniqueGuestSlug(guest.invitationId, guest.name);
      await prisma.guest.update({ where: { id: guest.id }, data: { slug } });
    }
  } catch (error) {
    console.error("Failed to backfill missing guest slugs:", error);
  }
}

/** PlatformConfig key marking that ensureUnsharedGuestLinksHaveCodes() has run. */
const GUEST_LINK_CODES_MIGRATED_KEY = "migration.guestLinkCodes";

/**
 * One-time move of existing guests onto unguessable links. Guest links used
 * to be just the name (`/sabado/ana-silva`), so anyone who knew a name on the
 * list could open that guest's invitation and answer for them; now they end
 * in a random code (`/sabado/ana-silva-yeuejhjs`). This gives the code to
 * every guest whose link can't have been shared through the app yet: never
 * sent a message (manual, WhatsApp or automatic) and never opened. Guests
 * whose link may be out there keep it, so nothing already sent breaks. Runs
 * once per database, recorded in PlatformConfig.
 */
async function ensureUnsharedGuestLinksHaveCodes() {
  try {
    const done = await prisma.platformConfig.findUnique({ where: { key: GUEST_LINK_CODES_MIGRATED_KEY } });
    if (done) return;

    const unshared = await prisma.guest.findMany({
      where: {
        slug: { not: null }, // guests without a link get one from ensureGuestSlugsBackfilled()
        openedCount: 0,
        sentMessages: { none: {} },
        tableRevealNotifiedAt: null,
        rsvpReminderNotifiedAt: null,
        thankYouNotifiedAt: null,
      },
      select: { id: true, name: true, slug: true, invitationId: true },
    });

    const { generateUniqueGuestSlug } = await import("./guests/generateGuestSlug");
    for (const guest of unshared) {
      // Keep the readable part (which may be a custom link the owner chose).
      const slug = await generateUniqueGuestSlug(guest.invitationId, guest.slug as string);
      await prisma.guest.update({ where: { id: guest.id }, data: { slug } });
    }

    await prisma.platformConfig.create({
      data: { key: GUEST_LINK_CODES_MIGRATED_KEY, value: new Date().toISOString() },
    });
    if (unshared.length > 0) {
      console.log(`Added a random code to ${unshared.length} unshared guest link(s).`);
    }
  } catch (error) {
    console.error("Failed to add random codes to unshared guest links:", error);
  }
}

/**
 * Gives every invitation without one a `previewCode`, the random part of
 * its preview link (`/{slug}/preview-{previewCode}`) — invitations created
 * before preview links had a code. Runs on every boot; a no-op once every
 * invitation has one.
 */
async function ensurePreviewCodesBackfilled() {
  try {
    const missing = await prisma.invitation.findMany({ where: { previewCode: null }, select: { id: true } });
    if (missing.length === 0) return;

    const { randomCode } = await import("./random-code");
    for (const inv of missing) {
      await prisma.invitation.update({ where: { id: inv.id }, data: { previewCode: randomCode() } });
    }
  } catch (error) {
    console.error("Failed to backfill invitation preview codes:", error);
  }
}

/** PlatformConfig key marking that every existing photo got its small copy. */
const SMALL_PHOTOS_BACKFILLED_KEY = "migration.smallPhotos";

/**
 * One-time: photos uploaded before small copies existed (src/lib/photo-variants.ts)
 * get theirs, so guests' phones load the small one for them too. Only with
 * storage configured; recorded as done once every photo has one, so a photo
 * that failed is retried at the next start. The invitation falls back to the
 * full photo meanwhile.
 */
async function ensureSmallPhotosBackfilled() {
  if (!process.env.S3_PUBLIC_URL || !process.env.S3_BUCKET_NAME) return;
  try {
    const done = await prisma.platformConfig.findUnique({ where: { key: SMALL_PHOTOS_BACKFILLED_KEY } });
    if (done) return;
    const invitations = await prisma.invitation.findMany({
      select: { splashImage: true, storyImage: true, closingImage: true, brideImage: true, groomImage: true, heroImage: true, galleryImages: true },
    });
    const { backfillSmallPhotos, invitationPhotoUrls } = await import("./photo-variants-server");
    const { made, failed } = await backfillSmallPhotos(invitations.flatMap(invitationPhotoUrls));
    if (made > 0) console.log(`Made small copies of ${made} photo(s).`);
    if (failed === 0) {
      await prisma.platformConfig.create({ data: { key: SMALL_PHOTOS_BACKFILLED_KEY, value: new Date().toISOString() } });
    }
  } catch (error) {
    console.error("Failed to make small copies of existing photos:", error);
  }
}

/** PlatformConfig key marking that the shared app got its first plans. */
const PLANS_SEEDED_KEY = "migration.plans";

/**
 * One-time, on the shared app: the first price list (DEFAULT_PLANS in
 * src/lib/plans.ts), for /admin to change, and a hidden "Fundador" plan with
 * no limits for every customer who already had an invitation before plans
 * existed, so nobody already sending messages is stopped by them. /admin can
 * move those customers to another plan later.
 */
async function ensurePlansSeeded() {
  if (!isPlatformInstance()) return;
  try {
    const done = await prisma.platformConfig.findUnique({ where: { key: PLANS_SEEDED_KEY } });
    if (done) return;
    const { DEFAULT_PLANS } = await import("./plans");
    await prisma.$transaction(async (tx) => {
      if ((await tx.plan.count()) === 0) {
        await tx.plan.createMany({ data: DEFAULT_PLANS });
      }
      const existing = await tx.user.findMany({
        where: { planId: null, invitations: { some: {} } },
        select: { id: true },
      });
      if (existing.length > 0) {
        const founder = await tx.plan.create({
          data: {
            name: "Fundador", audience: "Clientes de antes dos planos", features: "", price: 0,
            isPublic: false, position: 99,
          },
        });
        await tx.user.updateMany({
          where: { id: { in: existing.map((u) => u.id) } },
          data: { planId: founder.id, planGrantedAt: new Date() },
        });
      }
      await tx.platformConfig.create({ data: { key: PLANS_SEEDED_KEY, value: new Date().toISOString() } });
    });
  } catch (error) {
    console.error("Failed to set up the first plans:", error);
  }
}

/** PlatformConfig key marking that every existing invitation got its account's plan. */
const EVENT_PLANS_KEY = "migration.planPerEvent";

/**
 * One-time, on the shared app, when plans moved from the account to each event:
 * every invitation of an account with a plan gets that plan, so nothing a
 * customer paid for stops, and the new price list (EVENT_PLANS) is added,
 * hidden from the landing page. Only adds: User.planId stays as it was.
 */
async function ensurePlanPerEvent() {
  if (!isPlatformInstance()) return;
  try {
    const done = await prisma.platformConfig.findUnique({ where: { key: EVENT_PLANS_KEY } });
    if (done) return;
    const { EVENT_PLANS } = await import("./plans");
    await prisma.$transaction(async (tx) => {
      const accounts = await tx.user.findMany({
        where: { planId: { not: null } },
        select: { id: true, planId: true, planGrantedAt: true },
      });
      for (const { id, planId, planGrantedAt } of accounts) {
        await tx.invitation.updateMany({ where: { userId: id, planId: null }, data: { planId, planGrantedAt } });
      }
      const existing = new Set((await tx.plan.findMany({ select: { name: true } })).map((p) => p.name));
      await tx.plan.createMany({ data: EVENT_PLANS.filter((p) => !existing.has(p.name)) });
      await tx.platformConfig.create({ data: { key: EVENT_PLANS_KEY, value: new Date().toISOString() } });
    });
  } catch (error) {
    console.error("Failed to give each event its plan:", error);
  }
}

/**
 * One-time, on the shared app, when the landing page got the free plan: it
 * shows the per-event price list (EVENT_PLANS) instead of the older one. The
 * older plans are only hidden: the events that have them keep them.
 */
async function ensureEventPlansPublic() {
  if (!isPlatformInstance()) return;
  try {
    const key = "migration.publicEventPlans";
    if (await prisma.platformConfig.findUnique({ where: { key } })) return;
    const { EVENT_PLANS } = await import("./plans");
    const names = EVENT_PLANS.map((p) => p.name);
    await prisma.$transaction(async (tx) => {
      const { count } = await tx.plan.updateMany({ where: { name: { in: names } }, data: { isPublic: true } });
      // Never leaves the page with no prices, whatever was renamed in /admin.
      if (count > 0) await tx.plan.updateMany({ where: { name: { notIn: names } }, data: { isPublic: false } });
      await tx.platformConfig.create({ data: { key, value: new Date().toISOString() } });
    });
  } catch (error) {
    console.error("Failed to show the new price list:", error);
  }
}

/**
 * One-time, on the shared app: adds the made-to-measure plan (CUSTOM_PLAN),
 * last on the landing page, and the support line to the paid plans shown there.
 * Whatever else was changed in /admin stays as it is.
 */
async function ensureCustomPlanAdded() {
  if (!isPlatformInstance()) return;
  try {
    const key = "migration.customPlan";
    if (await prisma.platformConfig.findUnique({ where: { key } })) return;
    const { CUSTOM_PLAN, withSupport } = await import("./plans");
    await prisma.$transaction(async (tx) => {
      const plans = await tx.plan.findMany({ select: { id: true, name: true, features: true, isPublic: true, priceFrom: true, position: true } });
      for (const plan of plans.filter((p) => p.isPublic && !p.priceFrom)) {
        const features = withSupport(plan.features);
        if (features) await tx.plan.update({ where: { id: plan.id }, data: { features } });
      }
      if (!plans.some((p) => p.name === CUSTOM_PLAN.name)) {
        const last = Math.max(0, ...plans.filter((p) => p.isPublic).map((p) => p.position));
        await tx.plan.create({ data: { ...CUSTOM_PLAN, position: last + 1 } });
      }
      await tx.platformConfig.create({ data: { key, value: new Date().toISOString() } });
    });
  } catch (error) {
    console.error("Failed to add the made-to-measure plan:", error);
  }
}

/**
 * One-time, on the shared app, when the free plan arrived: the invitations
 * already there keep what they were made with (their tables, 6 months after
 * the event, names that can change). Only then are the new terms' shorter
 * times applied to anyone (src/lib/retention-server.ts).
 */
async function ensureOldTermsMarked() {
  if (!isPlatformInstance()) return;
  try {
    const key = "migration.oldTerms";
    if (await prisma.platformConfig.findUnique({ where: { key } })) return;
    await prisma.$transaction([
      prisma.invitation.updateMany({ data: { oldTerms: true } }),
      prisma.platformConfig.create({ data: { key, value: new Date().toISOString() } }),
    ]);
  } catch (error) {
    console.error("Failed to mark the invitations from before the free plan:", error);
  }
}

// The marketing instance (vitana.rsvp) has no database at all — see
// src/lib/instance-mode.ts. Next preloads every route module at startup, so
// this file still gets imported there; don't let that fire boot-time queries.
if (!isMarketingInstance()) {
  ensureOwnerCreated();
  ensureInvitationSlugsBackfilled();
  ensurePreviewCodesBackfilled();
  // In order, so a guest whose link is only now being backfilled (already
  // with a code) doesn't get a second code from the one-time migration.
  ensureUnsharedGuestLinksHaveCodes().then(ensureGuestSlugsBackfilled);
  ensureSmallPhotosBackfilled();
  // In order: the accounts get their plans first, then their invitations, then
  // the landing page the plans added there, and the made-to-measure one.
  ensurePlansSeeded().then(ensurePlanPerEvent).then(ensureEventPlansPublic).then(ensureCustomPlanAdded);
  ensureOldTermsMarked();
}

