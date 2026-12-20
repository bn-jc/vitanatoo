import { prisma } from "@/lib/db";
import { isPlatformInstance } from "@/lib/instance-mode";
import { deleteInvitationAssets } from "@/lib/storage";
import { logError, logInfo } from "@/lib/logger";
import { RETENTION_MONTHS, addMonths, retentionDeletesOn } from "@/lib/retention";

/**
 * The server side of retention (src/lib/retention.ts): it runs on the shared
 * app (`platform`) only, whose terms promise it. A couple's own instance
 * keeps its invitations until the couple deletes them.
 */

/** PlatformConfig key holding when retention began on this database (ISO date). */
export const RETENTION_STARTED_KEY = "retention.startedAt";

/** Whether this instance deletes invitations after their event. */
export function retentionApplies(): boolean {
  return isPlatformInstance();
}

/**
 * When retention began on this database, recorded the first time anything
 * asks (the dashboard's notice or the cron), so every invitation gets
 * RETENTION_WARNING_DAYS of notice however long ago its event was.
 */
export async function getRetentionStartedAt(now: Date = new Date()): Promise<Date> {
  const existing = await prisma.platformConfig.findUnique({ where: { key: RETENTION_STARTED_KEY } });
  if (existing) return new Date(existing.value);
  try {
    await prisma.platformConfig.create({ data: { key: RETENTION_STARTED_KEY, value: now.toISOString() } });
    return now;
  } catch {
    // Another request recorded it first: theirs stands.
    const row = await prisma.platformConfig.findUnique({ where: { key: RETENTION_STARTED_KEY } });
    return row ? new Date(row.value) : now;
  }
}

/** When this invitation will be deleted, or null (no event date, or not the shared app). */
export async function invitationDeletesOn(eventDate: Date | null, now: Date = new Date()): Promise<Date | null> {
  if (!retentionApplies() || !eventDate) return null;
  return retentionDeletesOn(eventDate, await getRetentionStartedAt(now));
}

/**
 * Deletes every invitation whose retention has ended, as its owner deleting
 * it would: its files (deleteInvitationAssets(), only those in the owner's
 * folder), then the row, which takes its guests, tables, messages and sent
 * messages with it. Returns how many went, and how many failed (to retry on
 * the next run).
 */
export async function deleteExpiredInvitations(now: Date = new Date()): Promise<{ deleted: number; failed: number }> {
  if (!retentionApplies()) return { deleted: 0, failed: 0 };
  const startedAt = await getRetentionStartedAt(now);

  // A few days' slack, since month arithmetic doesn't run backwards exactly
  // (31 Aug + 6 months is 28 Feb); each candidate is checked exactly below.
  const cutoff = new Date(addMonths(now, -RETENTION_MONTHS).getTime() + 4 * 24 * 60 * 60 * 1000);
  const candidates = await prisma.invitation.findMany({
    where: { eventDate: { not: null, lte: cutoff } },
  });

  let deleted = 0;
  let failed = 0;
  for (const invitation of candidates) {
    const deletesOn = retentionDeletesOn(invitation.eventDate, startedAt);
    if (!deletesOn || deletesOn > now) continue;
    try {
      await deleteInvitationAssets(invitation);
      await prisma.invitation.delete({ where: { id: invitation.id } });
      deleted++;
      logInfo("retention", `Deleted invitation ${invitation.id} (event ${invitation.eventDate?.toISOString().slice(0, 10)}, owner ${invitation.userId})`);
    } catch (error) {
      failed++;
      logError(`retention: deleting invitation ${invitation.id}`, error);
    }
  }
  return { deleted, failed };
}
