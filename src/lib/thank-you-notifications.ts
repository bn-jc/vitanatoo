/**
 * Post-wedding thank-you WhatsApp (the vitana_agradecimento template) to the
 * guests who confirmed (see POST /api/cron/thank-you). Configured per
 * invitation in Settings > Secções: whether it's on and how many days after
 * eventDate it goes out.
 */

export const THANK_YOU_DEFAULT_DAYS_AFTER = 1;
export const THANK_YOU_MAX_DAYS_AFTER = 30;

/**
 * How many days past the scheduled day the cron still sends. Covers a
 * scheduler that was down on the day, or the owner turning the feature on a
 * little late, without ever surprising guests weeks afterwards. Guests are
 * marked (Guest.thankYouNotifiedAt), so the window never causes a resend.
 */
export const THANK_YOU_GRACE_DAYS = 7;

export function isValidThankYouDaysAfter(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= THANK_YOU_MAX_DAYS_AFTER;
}

/** UTC calendar day the thank-you goes out on: eventDate + daysAfter. */
export function computeThankYouTriggerDate(eventDate: Date, daysAfter: number | null | undefined): Date {
  const days = isValidThankYouDaysAfter(daysAfter) ? daysAfter : THANK_YOU_DEFAULT_DAYS_AFTER;
  return new Date(Date.UTC(eventDate.getUTCFullYear(), eventDate.getUTCMonth(), eventDate.getUTCDate() + days));
}

function startOfUtcDay(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/** True from the trigger day through THANK_YOU_GRACE_DAYS after it. */
export function isWithinThankYouWindow(triggerDate: Date, now: Date): boolean {
  const today = startOfUtcDay(now);
  const start = startOfUtcDay(triggerDate);
  return today >= start && today <= start + THANK_YOU_GRACE_DAYS * 24 * 60 * 60 * 1000;
}

/**
 * Start of the UTC day after the wedding: a message the owner sends a guest
 * from then on is taken as their own thank-you, so the automatic one skips
 * that guest. Messages on the day itself ("see you at 15h") don't count.
 */
export function manualThankYouCutoff(eventDate: Date): Date {
  return new Date(Date.UTC(eventDate.getUTCFullYear(), eventDate.getUTCMonth(), eventDate.getUTCDate() + 1));
}

/** Where the thank-you stands for an invitation, for the Settings card. `date` is the UTC day it sends on. */
export type ThankYouState =
  | { kind: "off" }
  | { kind: "no-date" }
  | { kind: "scheduled"; date: Date }
  | { kind: "sending"; date: Date }
  | { kind: "past"; date: Date };

export function getThankYouState(
  inv: { thankYouEnabled?: boolean | null; thankYouDaysAfter?: number | null; eventDate?: string | Date | null },
  now: Date = new Date()
): ThankYouState {
  if (!inv.thankYouEnabled) return { kind: "off" };
  if (!inv.eventDate) return { kind: "no-date" };
  const eventDate = new Date(inv.eventDate);
  if (Number.isNaN(eventDate.getTime())) return { kind: "no-date" };

  const date = computeThankYouTriggerDate(eventDate, inv.thankYouDaysAfter);
  if (startOfUtcDay(now) < date.getTime()) return { kind: "scheduled", date };
  if (isWithinThankYouWindow(date, now)) return { kind: "sending", date };
  return { kind: "past", date };
}

/**
 * Whether the owner may send the thank-you by hand ("Enviar agora" in
 * Mensagens › Confirmados): from the wedding day on, whatever the automatic
 * setting or its sending window.
 */
export function canSendThankYouNow(eventDate: string | Date | null | undefined, now: Date = new Date()): boolean {
  if (!eventDate) return false;
  const d = new Date(eventDate);
  if (Number.isNaN(d.getTime())) return false;
  return startOfUtcDay(now) >= startOfUtcDay(d);
}

/** Who the manual thank-you goes to: confirmed, with a phone, not thanked yet (Guest.thankYouNotifiedAt). */
export function canGetThankYou(guest: { status?: string | null; phone?: string | null; thankYouNotifiedAt?: string | Date | null }): boolean {
  return guest.status === "CONFIRMED" && !!guest.phone && !guest.thankYouNotifiedAt;
}
