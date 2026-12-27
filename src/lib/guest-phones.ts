/**
 * A guest's WhatsApp numbers: `phone`, and optionally `secondPhone` (e.g. the
 * wife's, for a couple invited together). Every message to the guest goes to
 * both, so each has the invitation, and if one isn't on WhatsApp the other
 * still gets it. `secondPhone` is only ever set when `phone` is
 * (normalizeGuestPhones()), so "has a number" is still just `guest.phone`.
 */

export interface GuestPhones {
  phone?: string | null;
  secondPhone?: string | null;
}

/** The guest's numbers, the main one first; empty when there's none. */
export function guestPhones(guest: GuestPhones): string[] {
  return [...new Set([guest.phone?.trim(), guest.secondPhone?.trim()].filter((p): p is string => !!p))];
}

/** A guest as the dashboard lists them, with how their last message went. */
export interface ContactedGuest extends GuestPhones {
  lastMessageStatus?: "SENT" | "FAILED" | null;
  lastMessageFailedPhones?: string[];
}

/**
 * The guest's numbers the last message didn't reach, while it did reach the
 * other: the guest was reached, but this number needs fixing. A number
 * changed since is no longer one of theirs, so it isn't listed.
 */
export function unreachedPhones(guest: ContactedGuest): string[] {
  if (guest.lastMessageStatus !== "SENT") return [];
  const phones = guestPhones(guest);
  return phones.length > 1 ? phones.filter((p) => guest.lastMessageFailedPhones?.includes(p)) : [];
}

/** A Mozambican number spaced to read, "84 123 4567"; any other as stored. */
export function displayPhone(phone: string): string {
  return /^8\d{8}$/.test(phone) ? `${phone.slice(0, 2)} ${phone.slice(2, 5)} ${phone.slice(5)}` : phone;
}

/** What to store (from validated numbers): a second number on its own becomes the main one, and a repeated one is dropped. */
export function normalizeGuestPhones(phone: string | null | undefined, secondPhone: string | null | undefined): { phone: string | null; secondPhone: string | null } {
  const [first = null, second = null] = guestPhones({ phone, secondPhone });
  return { phone: first, secondPhone: second };
}
