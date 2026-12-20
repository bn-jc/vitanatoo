/**
 * How long the shared app keeps an invitation after its event (the terms,
 * section 7). Pure date arithmetic, safe for client bundles: the server side
 * (when retention started, the deletion itself) is in retention-server.ts.
 *
 * An invitation is deleted RETENTION_MONTHS after its eventDate, with its
 * guests, answers, messages and files. One without a date has no event to
 * count from and is kept. So that nobody loses an invitation without the
 * dashboard's notice first, no invitation is deleted sooner than
 * RETENTION_WARNING_DAYS after retention started on this database: those
 * whose event was long ago when it shipped get the same 30 days' notice.
 */

export const RETENTION_MONTHS = 6;
export const RETENTION_WARNING_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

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

/**
 * When the invitation will be deleted, or null if it never will be (no event
 * date). `retentionStartedAt` is when retention began on this database; a
 * date sooner than RETENTION_WARNING_DAYS after it moves out to that.
 */
export function retentionDeletesOn(
  eventDate: Date | string | null | undefined,
  retentionStartedAt: Date | null
): Date | null {
  if (!eventDate) return null;
  const event = new Date(eventDate);
  if (Number.isNaN(event.getTime())) return null;
  const due = addMonths(event, RETENTION_MONTHS);
  if (!retentionStartedAt) return due;
  const earliest = new Date(retentionStartedAt.getTime() + RETENTION_WARNING_DAYS * DAY_MS);
  return due > earliest ? due : earliest;
}

/** Whole days left until `deletesOn` (0 on the day itself), for the dashboard's notice. */
export function daysUntil(deletesOn: Date, now: Date): number {
  return Math.max(0, Math.ceil((deletesOn.getTime() - now.getTime()) / DAY_MS));
}

/** Whether the dashboard warns about the deletion: within its last RETENTION_WARNING_DAYS. */
export function isRetentionWarningDue(deletesOn: Date | null, now: Date): boolean {
  if (!deletesOn) return false;
  return deletesOn.getTime() - now.getTime() <= RETENTION_WARNING_DAYS * DAY_MS;
}
