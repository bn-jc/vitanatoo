/** With no explicit rsvpDeadlineDate, RSVPs close this many days before the event. */
export const DEFAULT_RSVP_DAYS_BEFORE_EVENT = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

interface DeadlineSource {
  rsvpDeadlineDate?: string | Date | null;
  eventDate?: string | Date | null;
}

/**
 * When RSVPs close for an invitation: its explicit rsvpDeadlineDate, or
 * DEFAULT_RSVP_DAYS_BEFORE_EVENT days before eventDate. `isDefault` says
 * which. Null when neither date is set (RSVPs never close).
 */
export function getRsvpDeadline(inv: DeadlineSource): { date: Date; isDefault: boolean } | null {
  if (inv.rsvpDeadlineDate) return { date: new Date(inv.rsvpDeadlineDate), isDefault: false };
  if (inv.eventDate) {
    const eventTime = new Date(inv.eventDate).getTime();
    return { date: new Date(eventTime - DEFAULT_RSVP_DAYS_BEFORE_EVENT * DAY_MS), isDefault: true };
  }
  return null;
}

export function isRsvpDeadlinePassed(inv: DeadlineSource, now: Date = new Date()): boolean {
  const deadline = getRsvpDeadline(inv);
  return !!deadline && now > deadline.date;
}

/** Whole days until `deadline`, rounded up (so any time left counts as 1); 0 once it has passed. */
export function daysUntil(deadline: Date, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((deadline.getTime() - now.getTime()) / DAY_MS));
}
