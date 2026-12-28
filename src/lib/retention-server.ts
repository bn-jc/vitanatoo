import { prisma } from "@/lib/db";
import { isPlatformInstance } from "@/lib/instance-mode";
import { deleteInvitationWithFiles } from "@/lib/delete-invitation";
import { logError, logInfo } from "@/lib/logger";
import { DAY_MS, FREE_RETENTION_DAYS, RETENTION_EMAIL_DAYS, retentionDeletesOn, type RetainedEvent } from "@/lib/retention";
import { sendEmail } from "@/lib/email";
import { getSiteUrl } from "@/lib/site-url";
import { formatDate } from "@/lib/date-utils";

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

/** PlatformConfig key marking that the invitations from before the free plan were told apart (src/lib/db.ts). */
export const OLD_TERMS_KEY = "migration.oldTerms";

/**
 * When this invitation will be deleted, or null (no event date, or not the
 * shared app). Until the older invitations have been marked as such, everyone
 * gets their 6 months: a failed boot step must never delete one early.
 */
async function deletionDates(now: Date): Promise<(invitation: RetainedEvent) => Date | null> {
  const startedAt = await getRetentionStartedAt(now);
  const marked = !!(await prisma.platformConfig.findUnique({ where: { key: OLD_TERMS_KEY } }));
  return (invitation) => retentionDeletesOn(marked ? invitation : { ...invitation, oldTerms: true }, startedAt);
}

export async function invitationDeletesOn(invitation: RetainedEvent, now: Date = new Date()): Promise<Date | null> {
  if (!retentionApplies() || !invitation.eventDate) return null;
  return (await deletionDates(now))(invitation);
}

export interface RetentionRun {
  /** Owners emailed that their invitation is about to go. */
  warned: number;
  deleted: number;
  /** To retry on the next run. */
  failed: number;
}

/**
 * The daily run. Emails the owner RETENTION_EMAIL_DAYS before an invitation is
 * deleted, once, then deletes every one whose retention has ended, as its owner
 * deleting it would: its files (deleteInvitationWithFiles(), only those in the
 * owner's folder), then the row, which takes its guests, tables, messages and
 * sent messages with it. Nothing goes without that warning first, so an
 * invitation that loses its plan late still gets those days.
 */
export async function runRetention(now: Date = new Date()): Promise<RetentionRun> {
  const run: RetentionRun = { warned: 0, deleted: 0, failed: 0 };
  if (!retentionApplies()) return run;
  const deletesOnOf = await deletionDates(now);

  // The soonest any is due: the free plan's, less the days of warning (and one
  // of slack). Each candidate is checked exactly below.
  const cutoff = new Date(now.getTime() - (FREE_RETENTION_DAYS - RETENTION_EMAIL_DAYS - 1) * DAY_MS);
  const candidates = await prisma.invitation.findMany({
    where: { eventDate: { not: null, lte: cutoff } },
    include: { user: { select: { email: true, name: true } } },
  });

  for (const { user, ...invitation } of candidates) {
    const deletesOn = deletesOnOf(invitation);
    if (!deletesOn || deletesOn.getTime() - now.getTime() > RETENTION_EMAIL_DAYS * DAY_MS) continue;
    try {
      if (!invitation.deletionWarnedAt) {
        // Marked whether or not the email gets there: the dashboard has said it all along.
        const earliest = new Date(now.getTime() + RETENTION_EMAIL_DAYS * DAY_MS);
        const sent = user.email ? await sendEmail(warningEmail(user.email, invitation, deletesOn > earliest ? deletesOn : earliest)) : false;
        if (!sent) logInfo("retention", `Could not email the owner of invitation ${invitation.id} that it's about to be deleted`);
        await prisma.invitation.update({ where: { id: invitation.id }, data: { deletionWarnedAt: now } });
        run.warned++;
        continue;
      }
      // A few hours' slack: the cron doesn't run at exactly the same time every day.
      const warnedFor = now.getTime() - invitation.deletionWarnedAt.getTime();
      if (deletesOn > now || warnedFor < RETENTION_EMAIL_DAYS * DAY_MS - DAY_MS / 4) continue;
      await deleteInvitationWithFiles(invitation);
      run.deleted++;
      logInfo("retention", `Deleted invitation ${invitation.id} (event ${invitation.eventDate?.toISOString().slice(0, 10)}, owner ${invitation.userId})`);
    } catch (error) {
      run.failed++;
      logError(`retention: invitation ${invitation.id}`, error);
    }
  }
  return run;
}

const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** "Vai ser apagado", with the date and how to keep the guest list. */
function warningEmail(to: string, invitation: { id: string; title: string }, deletesOn: Date) {
  const day = formatDate(deletesOn.toISOString());
  const list = `${getSiteUrl()}/dashboard/${invitation.id}/guests`;
  return {
    to,
    subject: `O seu convite vai ser apagado a ${day}`,
    body: `<p>Olá!</p>
<p>O evento já passou, por isso o convite <strong>${escapeHtml(invitation.title)}</strong> vai ser apagado a <strong>${day}</strong>, com os convidados, as respostas, as mensagens e as fotografias.</p>
<p>Se quiser guardar a lista de convidados, <a href="${list}">exporte-a para Excel</a> antes dessa data.</p>
<p>Vitana.rsvp</p>`,
  };
}
