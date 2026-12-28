/**
 * How long the shared app keeps an invitation after its event (the terms,
 * section 8). Pure date arithmetic, safe for client bundles: the server side
 * (when retention started, the deletion itself) is in retention-server.ts.
 *
 * An invitation is deleted this long after its eventDate, with its guests,
 * answers, messages and files: FREE_RETENTION_DAYS on the free plan,
 * PAID_RETENTION_MONTHS with a paid one, and OLD_RETENTION_MONTHS for those
 * made before the free plan, which were promised it. One without a date has no
 * event to count from and is kept. So that nobody loses an invitation without
 * the dashboard's notice first, no invitation is deleted sooner than
 * RETENTION_WARNING_DAYS after retention started on this database.
 */

export const FREE_RETENTION_DAYS = 14;
export const PAID_RETENTION_MONTHS = 2;
export const OLD_RETENTION_MONTHS = 6;
/** How long before the deletion the dashboard starts to warn (never before the event itself). */
export const RETENTION_WARNING_DAYS = 30;
/** How long before it the owner is emailed. */
export const RETENTION_EMAIL_DAYS = 3;

export const DAY_MS = 24 * 60 * 60 * 1000;

export interface RetainedEvent {
  eventDate?: Date | string | null;
  planId?: string | null;
  oldTerms?: boolean | null;
}

/** `date` plus `months` calendar months, clamped to the month's last day (31 Aug + 6 → 28/29 Feb). */
export function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

/** "2 semanas", "2 meses" or "6 meses": how long this one is kept after its event. */
export function retentionLength(event: Omit<RetainedEvent, "eventDate">): string {
  if (event.oldTerms) return `${OLD_RETENTION_MONTHS} meses`;
  return event.planId ? `${PAID_RETENTION_MONTHS} meses` : `${FREE_RETENTION_DAYS / 7} semanas`;
}

/**
 * When the invitation will be deleted, or null if it never will be (no event
 * date). `retentionStartedAt` is when retention began on this database; a
 * date sooner than RETENTION_WARNING_DAYS after it moves out to that.
 */
export function retentionDeletesOn(invitation: RetainedEvent, retentionStartedAt: Date | null): Date | null {
  if (!invitation.eventDate) return null;
  const event = new Date(invitation.eventDate);
  if (Number.isNaN(event.getTime())) return null;
  const due = invitation.oldTerms ? addMonths(event, OLD_RETENTION_MONTHS)
    : invitation.planId ? addMonths(event, PAID_RETENTION_MONTHS)
    : new Date(event.getTime() + FREE_RETENTION_DAYS * DAY_MS);
  if (!retentionStartedAt) return due;
  const earliest = new Date(retentionStartedAt.getTime() + RETENTION_WARNING_DAYS * DAY_MS);
  return due > earliest ? due : earliest;
}

/** Whole days left until `deletesOn` (0 on the day itself), for the dashboard's notice. */
export function daysUntil(deletesOn: Date, now: Date): number {
  return Math.max(0, Math.ceil((deletesOn.getTime() - now.getTime()) / DAY_MS));
}

/** Whether the dashboard warns about the deletion: within its last RETENTION_WARNING_DAYS, once the event has come. */
export function isRetentionWarningDue(deletesOn: Date | null, now: Date, eventDate?: Date | string | null): boolean {
  if (!deletesOn || (eventDate && new Date(eventDate) > now)) return false;
  return deletesOn.getTime() - now.getTime() <= RETENTION_WARNING_DAYS * DAY_MS;
}
