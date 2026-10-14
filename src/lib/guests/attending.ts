/**
 * How many people a guest entry brings. `count` is how many the couple
 * invited; a guest who confirms can say fewer are coming
 * (Guest.attendingCount, asked when Invitation.askAttendingCount is on),
 * never more. Everything that adds up people who'll be there (headcounts,
 * seats at a table, the confirmation card) goes through peopleComing().
 */

export interface AttendingGuest {
  count: number;
  attendingCount?: number | null;
}

/** People coming for this entry: attendingCount when set, else everyone invited. */
export function peopleComing(g: AttendingGuest): number {
  const invited = Math.max(g.count, 0);
  if (g.attendingCount == null) return invited;
  return Math.min(Math.max(g.attendingCount, 1), invited || 1);
}

/** Whether fewer than everyone invited are coming. */
export function isComingWithFewer(g: AttendingGuest): boolean {
  return g.attendingCount != null && peopleComing(g) < g.count;
}

/**
 * What to store for a number of people coming: null when it's everyone (the
 * default, so a later rise in `count` still means everyone), the number
 * itself when fewer, or undefined when it isn't a whole number from 1 to
 * `count`. Takes null/"" for "everyone".
 */
export function normalizeAttendingCount(input: unknown, count: number): number | null | undefined {
  if (input === null || input === "") return null;
  const n = Number(input);
  if (!Number.isInteger(n) || n < 1 || n > Math.max(count, 1)) return undefined;
  return n >= count ? null : n;
}

/** People sitting at a table: everyone not declined, as many as are coming. */
export function seatsTaken(guests: Iterable<AttendingGuest & { status: string }>): number {
  let seats = 0;
  for (const g of guests) if (g.status !== "DECLINED") seats += peopleComing(g);
  return seats;
}
