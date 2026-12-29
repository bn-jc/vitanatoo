/**
 * `Invitation.nameOrder`: which of the couple is named first wherever the
 * app writes "A & B" — the invite's title (browser tab and WhatsApp link
 * preview), name lines in the invite's text, the WhatsApp messages and the
 * dashboard. Text only: the invite's layout (photos and the parents'
 * columns) always stays groom left, bride right.
 * Null (every invitation made before the setting existed) keeps each spot's
 * original order, which is groom first everywhere except a few dashboard
 * labels and the gatefold splash, so nothing changes until the couple picks one.
 */
import { isAnniversary, isBirthday, isHonoreeAge, honoreeName, ofHonoree } from "@/lib/invitation-types";

export const NAME_ORDERS = ["groom-first", "bride-first"] as const;
export type NameOrder = (typeof NAME_ORDERS)[number];

export function isNameOrder(value: unknown): value is NameOrder {
  return typeof value === "string" && (NAME_ORDERS as readonly string[]).includes(value);
}

/** `[groom, bride]` or `[bride, groom]` per `order`; `fallback` is the spot's
 * own order for an invitation that hasn't chosen one. */
export function inCoupleOrder<T>(
  groom: T,
  bride: T,
  order?: string | null,
  fallback: NameOrder = "groom-first",
): [T, T] {
  return (isNameOrder(order) ? order : fallback) === "bride-first" ? [bride, groom] : [groom, bride];
}

/** "Michael & Sarah", joining whichever of the two names are actually set, so
 * it never renders a lone " & " when one half is blank (e.g. an old demo). */
export function formatCoupleNames(
  groomName?: string | null,
  brideName?: string | null,
  order?: string | null,
  fallback?: NameOrder,
): string {
  return inCoupleOrder(groomName, brideName, order, fallback)
    .filter((n): n is string => !!n && n.trim() !== "")
    .join(" & ");
}

/** What the name helpers below need to know about an invitation. */
interface NamedInvitation {
  groomName?: string | null;
  brideName?: string | null;
  nameOrder?: string | null;
  type?: string | null;
  honoreeName?: string | null;
  honoreePronoun?: string | null;
  /** The years married, on a wedding anniversary. */
  honoreeAge?: number | null;
}

/**
 * Who the invitation is about, in full: the couple ("Tomás & Helena", in their
 * order) for a wedding, the birthday person ("Ayla Chambule") for a birthday.
 * Use it wherever an invitation's names are shown, so a birthday never shows
 * an empty "&".
 */
export function invitationNames(inv: NamedInvitation, fallback?: NameOrder): string {
  if (isBirthday(inv)) return honoreeName(inv);
  return formatCoupleNames(inv.groomName, inv.brideName, inv.nameOrder, fallback);
}

/** Room for a full "Casamento de …" sentence, short enough for a link preview. */
export const SHARE_TITLE_MAX_LENGTH = 100;

/** The invite's title (browser tab, WhatsApp link preview): the couple's own
 * `shareTitle` if they set one, else "Casamento de Luy & Ben", or for a
 * birthday "Aniversário da Ayla", or "1.º aniversário de casamento de Rui & Ana". */
export function inviteTitle(inv: NamedInvitation & { shareTitle?: string | null }): string {
  return inv.shareTitle?.trim() || eventName(inv);
}

/** "Casamento de Luy & Ben" / "Aniversário da Ayla": the event, named. Also
 * the calendar entry's title. */
export function eventName(inv: NamedInvitation): string {
  if (isBirthday(inv)) return `Aniversário ${ofHonoree({ ...inv, honoreeName: firstName(inv.honoreeName) })}`.trim();
  if (isAnniversary(inv)) return `${isHonoreeAge(inv.honoreeAge) ? `${inv.honoreeAge}.º aniversário` : "Aniversário"} de casamento de ${formatCoupleFirstNames(inv)}`;
  return `Casamento de ${formatCoupleFirstNames(inv)}`;
}

function firstName(fullName?: string | null): string {
  const trimmed = (fullName ?? "").trim();
  return trimmed.split(/\s+/)[0] || trimmed;
}

/** "Luy & Ben" — first names only, for titles and headings; for a birthday,
 * the birthday person's first name ("Ayla"). */
export function formatCoupleFirstNames(inv: NamedInvitation, fallback?: NameOrder): string {
  if (isBirthday(inv)) return firstName(inv.honoreeName);
  return formatCoupleNames(firstName(inv.groomName), firstName(inv.brideName), inv.nameOrder, fallback);
}

/** ["T", "H"] — each partner's initial, in the couple's order, for a
 * monogram (the wax-seal cover). A blank name is left out. */
export function coupleInitials(inv: NamedInvitation, fallback?: NameOrder): string[] {
  if (isBirthday(inv)) {
    const initial = firstName(inv.honoreeName).charAt(0).toLocaleUpperCase("pt-PT");
    return initial ? [initial] : [];
  }
  return inCoupleOrder(inv.groomName, inv.brideName, inv.nameOrder, fallback)
    .map((n) => firstName(n).charAt(0).toLocaleUpperCase("pt-PT"))
    .filter(Boolean);
}
