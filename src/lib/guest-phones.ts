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

/** Both numbers in one line, e.g. "841234567 · 861234567"; "" when there's none. */
export function guestPhonesLabel(guest: GuestPhones): string {
  return guestPhones(guest).join(" · ");
}

/** What to store (from validated numbers): a second number on its own becomes the main one, and a repeated one is dropped. */
export function normalizeGuestPhones(phone: string | null | undefined, secondPhone: string | null | undefined): { phone: string | null; secondPhone: string | null } {
  const [first = null, second = null] = guestPhones({ phone, secondPhone });
  return { phone: first, secondPhone: second };
}
