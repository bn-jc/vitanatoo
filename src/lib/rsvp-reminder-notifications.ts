/** How many days before rsvpDeadlineDate the automatic reminder fires (see POST /api/cron/rsvp-reminder). */
export const RSVP_REMINDER_DAYS_BEFORE = 3;

/**
 * A still-pending guest who was successfully messaged (by hand from the
 * Messages tab, or the automatic reminder itself) within this many days is
 * left out — of the automatic reminder if the owner just nudged them, and of
 * a manual bulk send if the automatic reminder just did — so nobody gets the
 * same reminder twice in a row.
 */
export const RSVP_REMINDER_RECENT_CONTACT_DAYS = 3;

/** Start of the UTC calendar day RSVP_REMINDER_RECENT_CONTACT_DAYS before `now`: contact on or after it counts as recent. */
export function recentContactCutoff(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - RSVP_REMINDER_RECENT_CONTACT_DAYS));
}

/** True when the automatic reminder reached this still-pending guest recently (see RSVP_REMINDER_RECENT_CONTACT_DAYS). */
export function wasRecentlyAutoReminded(
  guest: { status?: string | null; rsvpReminderNotifiedAt?: string | Date | null },
  now: Date = new Date()
): boolean {
  if (guest.status !== "PENDING" || !guest.rsvpReminderNotifiedAt) return false;
  const at = new Date(guest.rsvpReminderNotifiedAt);
  return !Number.isNaN(at.getTime()) && at.getTime() >= recentContactCutoff(now).getTime();
}

/** True when a still-pending guest's last message, by hand or automatic, went out recently (see RSVP_REMINDER_RECENT_CONTACT_DAYS). */
export function wasRecentlyContacted(
  guest: { status?: string | null; lastMessageStatus?: string | null; lastMessageAt?: string | Date | null },
  now: Date = new Date()
): boolean {
  if (guest.status !== "PENDING" || guest.lastMessageStatus !== "SENT" || !guest.lastMessageAt) return false;
  const at = new Date(guest.lastMessageAt);
  return !Number.isNaN(at.getTime()) && at.getTime() >= recentContactCutoff(now).getTime();
}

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
