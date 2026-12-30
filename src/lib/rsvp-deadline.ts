/** With no explicit rsvpDeadlineDate, RSVPs close this many days before the event. */
export const DEFAULT_RSVP_DAYS_BEFORE_EVENT = 7;

/**
 * The wedding's own timezone, used to decide when a deadline *day* ends.
 * Mozambique (CAT) is UTC+2 year-round with no daylight saving — the same
 * market the rest of the app assumes (e.g. Mozambican phone validation).
 */
export const EVENT_TIME_ZONE = "Africa/Maputo";
const EVENT_UTC_OFFSET_MS = 2 * 60 * 60 * 1000;

const DAY_MS = 24 * 60 * 60 * 1000;

interface DeadlineSource {
  rsvpDeadlineDate?: string | Date | null;
  eventDate?: string | Date | null;
}

/**
 * The last moment guests can RSVP.
 *
 * An explicit rsvpDeadlineDate is a calendar day (the settings form stores a
 * date input's value, i.e. midnight UTC), and guests are told "confirme até
 * o dia X" — so it closes at the *end* of that day in EVENT_TIME_ZONE, not at
 * its first instant. Without one, it's DEFAULT_RSVP_DAYS_BEFORE_EVENT days
 * before the event's exact start time. `isDefault` says which. Null when
 * neither date is set (RSVPs never close).
 */
export function getRsvpDeadline(inv: DeadlineSource): { date: Date; isDefault: boolean } | null {
  if (inv.rsvpDeadlineDate) {
    const day = new Date(inv.rsvpDeadlineDate);
    const endOfDayUtc = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() + 1) - 1;
    return { date: new Date(endOfDayUtc - EVENT_UTC_OFFSET_MS), isDefault: false };
  }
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

/** The deadline's calendar date as the couple and guests know it, e.g. "7 de novembro de 2026". */
export function formatRsvpDeadline(deadline: Date): string {
  return deadline.toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric", timeZone: EVENT_TIME_ZONE });
}

/** Whether a "YYYY-MM-DD" day (or a date starting with one) is before today in EVENT_TIME_ZONE. */
export function isPastDay(day: string, now: Date = new Date()): boolean {
  return day.slice(0, 10) < now.toLocaleDateString("en-CA", { timeZone: EVENT_TIME_ZONE });
}

/** Whether `deadline` falls on today's date in EVENT_TIME_ZONE (the last day to RSVP). */
export function isRsvpDeadlineToday(deadline: Date, now: Date = new Date()): boolean {
  const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: EVENT_TIME_ZONE });
  return deadline.getTime() >= now.getTime() && day(deadline) === day(now);
}
