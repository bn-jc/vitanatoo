/** How many days before rsvpDeadlineDate the automatic reminder fires (see POST /api/cron/rsvp-reminder). */
export const RSVP_REMINDER_DAYS_BEFORE = 3;

/** UTC calendar day the reminder should go out on, given the RSVP deadline. */
export function computeReminderTriggerDate(deadline: Date): Date {
  return new Date(Date.UTC(deadline.getUTCFullYear(), deadline.getUTCMonth(), deadline.getUTCDate() - RSVP_REMINDER_DAYS_BEFORE));
}

/**
 * Where the automatic RSVP reminder stands for an invitation, for the
 * dashboard to show next to the manual "Lembretes" send — so the owner knows
 * whether the cron already nudged (or is about to nudge) the same guests.
 * `date` is the UTC calendar day the cron sends on.
 */
export type AutoReminderState =
  | { kind: "off" }
  | { kind: "no-deadline" }
  | { kind: "scheduled"; date: Date }
  | { kind: "today"; date: Date }
  | { kind: "past"; date: Date };

export function getAutoReminderState(
  inv: { rsvpReminderEnabled?: boolean | null; rsvpDeadlineDate?: string | Date | null },
  now: Date = new Date()
): AutoReminderState {
  if (!inv.rsvpReminderEnabled) return { kind: "off" };
  if (!inv.rsvpDeadlineDate) return { kind: "no-deadline" };
  const deadline = new Date(inv.rsvpDeadlineDate);
  if (Number.isNaN(deadline.getTime())) return { kind: "no-deadline" };

  const date = computeReminderTriggerDate(deadline);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (date.getTime() > today) return { kind: "scheduled", date };
  if (date.getTime() === today) return { kind: "today", date };
  return { kind: "past", date };
}
