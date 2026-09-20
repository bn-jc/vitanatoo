/** How many days before rsvpDeadlineDate the automatic reminder fires (see POST /api/cron/rsvp-reminder). */
export const RSVP_REMINDER_DAYS_BEFORE = 3;

/** UTC calendar day the reminder should go out on, given the RSVP deadline. */
export function computeReminderTriggerDate(deadline: Date): Date {
  return new Date(Date.UTC(deadline.getUTCFullYear(), deadline.getUTCMonth(), deadline.getUTCDate() - RSVP_REMINDER_DAYS_BEFORE));
}
