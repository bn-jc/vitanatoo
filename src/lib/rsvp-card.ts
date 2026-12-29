import type { Invitation, InviteColors, ProgramItem } from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";
import { resolveInviteColors } from "@/lib/invite-colors";
import { formatDateBeautifully } from "@/lib/date-utils";
import { invitationNames } from "@/lib/couple-names";
import { ageLabel, isBirthday, isWedding } from "@/lib/invitation-types";
import { COVER_PHOTO_POSITION, photoPosition } from "@/lib/cover-focus";

/**
 * The personalised image sent with the WhatsApp confirmation when a guest
 * confirms (src/app/api/guests/[id]/route.ts): the guest's name, the
 * invitation's opening screen (parents, "Convidam-vos ao", the event title),
 * the couple's photo, "Presença confirmada · N pessoas", the date and the
 * venue or programme. This module decides *what* goes on the card; drawing
 * it is src/lib/rsvp-card-render.tsx.
 */

/** `Invitation.rsvpCardStyle`: "framed" = the couple's photo in their
 * hero photo shape (the default), "photo" = the photo fills the card.
 * (A stored "none", from when the WhatsApp reply could go without a card,
 * reads as "framed": the confirmation template always carries it.) */
export const RSVP_CARD_STYLES = ["framed", "photo"] as const;
export type RsvpCardStyle = (typeof RSVP_CARD_STYLES)[number];

export function isRsvpCardStyle(value: unknown): value is RsvpCardStyle {
  return typeof value === "string" && (RSVP_CARD_STYLES as readonly string[]).includes(value);
}

/** Unknown/missing values fall back to the default, "framed". */
export function resolveRsvpCardStyle(value: unknown): RsvpCardStyle {
  return isRsvpCardStyle(value) ? value : "framed";
}

/** `Invitation.rsvpCardTheme`: the framed card's colours. A card is an image,
 * so it can't follow each guest's light/dark setting the way the invite
 * does; the couple picks one. "light" (the default) is how most guests see
 * the invite; "dark" matches its dark mode. (The full-photo card is always
 * light text on the darkened photo.) */
export const RSVP_CARD_THEMES = ["light", "dark"] as const;
export type RsvpCardTheme = (typeof RSVP_CARD_THEMES)[number];

export function isRsvpCardTheme(value: unknown): value is RsvpCardTheme {
  return typeof value === "string" && (RSVP_CARD_THEMES as readonly string[]).includes(value);
}

/** Unknown/missing values fall back to the default, "light". */
export function resolveRsvpCardTheme(value: unknown): RsvpCardTheme {
  return isRsvpCardTheme(value) ? value : "light";
}

export type CardPhotoShape = NonNullable<Invitation["photoShape"]>;

/** What the card shows under the date:
 * - `venue`: one place (no programme, programme hidden, or every item at the
 *   same location) — "date · venue" on one line.
 * - `columns`: 2–3 items in more than one place, one column each (like the
 *   invite's own programme). A birthday's 1–3 items always.
 * - `rows`: 4 items, one row each.
 * - `summary`: 5+ items don't fit; the card points at the guest's
 *   invitation, which always carries the full programme. */
export type CardProgramme =
  | { kind: "venue"; venue: string }
  | { kind: "columns" | "rows"; items: ProgramItem[] }
  | { kind: "summary" };

export function getCardProgramme(inv: Pick<Invitation, "showProgram" | "programItems" | "location"> & { type?: string | null }): CardProgramme {
  const items = inv.showProgram ? (inv.programItems ?? []).filter((i) => i.time?.trim() || i.title?.trim()) : [];
  const locations = new Map<string, string>();
  for (const item of items) {
    const loc = item.location?.trim();
    // Keyed case-insensitively; keeps the first spelling for display.
    if (loc && !locations.has(loc.toLowerCase())) locations.set(loc.toLowerCase(), loc);
  }
  // A birthday (or wedding anniversary) shows its moments the way a wedding's are shown, even all in
  // one place: a party has one or two, and without the row its card would be
  // a different shape from a wedding's.
  if (!isWedding(inv) && items.length >= 1 && items.length <= 3) return { kind: "columns", items };
  if (items.length === 0 || locations.size <= 1) {
    const [only] = locations.values();
    return { kind: "venue", venue: only || inv.location?.trim() || "" };
  }
  if (items.length <= 3) return { kind: "columns", items };
  if (items.length === 4) return { kind: "rows", items };
  return { kind: "summary" };
}

/** The couple photo: the cover (splash) photo, else the story photo, else
 * the first gallery photo. */
export function pickCardPhoto(inv: Pick<Invitation, "splashImage" | "storyImage" | "galleryImages">): string | null {
  const candidates = [inv.splashImage, inv.storyImage, inv.galleryImages?.[0]?.url];
  return candidates.find((url): url is string => typeof url === "string" && url.trim() !== "") ?? null;
}

/** Where the card crops its photo: the focus point the couple chose for that
 * photo (the cover, or the story or first gallery photo the card falls back
 * to), else centre 25% like the invitation, keeping faces in view. */
export function cardPhotoPosition(inv: Pick<Invitation, "splashImage" | "splashFocus" | "storyImage" | "storyFocus" | "galleryImages">, photoUrl: string | null): string {
  if (photoUrl && photoUrl === inv.splashImage) return photoPosition(inv.splashFocus);
  // Falling back to the story or the first gallery photo: its own point, if any.
  if (photoUrl && photoUrl === inv.storyImage) return photoPosition(inv.storyFocus);
  if (photoUrl && photoUrl === inv.galleryImages?.[0]?.url) return photoPosition(inv.galleryImages[0].focus);
  return COVER_PHOTO_POSITION;
}

/** Splits "Luísa Maposse (em memória)" into the name and its memorial note,
 * the same pattern ParentName uses on the invite. */
export function splitMemorial(name: string): { name: string; memorial?: string } {
  const match = name.match(/\(?(em mem[óo]ria)\)?/i);
  if (!match || match.index === undefined) return { name: name.trim() };
  const rest = (name.slice(0, match.index) + name.slice(match.index + match[0].length)).replace(/\s+/g, " ").trim();
  return { name: rest, memorial: match[0] };
}

export interface RsvpCardData {
  style: RsvpCardStyle;
  guestName: string;
  /** People confirmed (Guest.count); shown as "N pessoa(s)". */
  count: number;
  colors: InviteColors;
  /** Template heading font: one of the families bundled in rsvp-card-render. */
  headingFont: string;
  photoUrl: string | null;
  /** CSS object-position for the photo (see cardPhotoPosition). */
  photoPosition: string;
  photoShape: CardPhotoShape;
  borderStyle: "none" | "thin" | "ornate";
  parentsText: string;
  /** [groom side, bride side] per row: fathers first, then mothers. Empty
   * when the invite doesn't show parents. */
  parentRows: [string, string][];
  welcomeText: string;
  eventTitle: string;
  /** "dos seus filhos" line, only shown under parents (as on the invite). */
  showChildrenLine: boolean;
  coupleNames: string;
  /** e.g. "Sábado, 28 de Novembro de 2026". */
  dateText: string;
  programme: CardProgramme;
}

export function buildRsvpCardData(
  inv: Invitation,
  guest: { name: string; count: number },
  style: RsvpCardStyle,
  /** Overrides inv.rsvpCardTheme (the Settings preview, before autosave). */
  theme?: RsvpCardTheme,
): RsvpCardData {
  const tmpl = getTemplate(inv.templateId || "vitana");
  const parentRows: [string, string][] = [];
  const hasParents = !!(inv.brideMother || inv.brideFather || inv.groomMother || inv.groomFather);
  if (inv.showParents !== false && hasParents) {
    if (inv.groomFather || inv.brideFather) parentRows.push([inv.groomFather || "", inv.brideFather || ""]);
    if (inv.groomMother || inv.brideMother) parentRows.push([inv.groomMother || "", inv.brideMother || ""]);
  }

  const photoUrl = pickCardPhoto(inv);
  return {
    style,
    guestName: guest.name.trim(),
    count: Math.max(1, guest.count || 1),
    colors: resolveInviteColors(inv, tmpl, resolveRsvpCardTheme(theme ?? inv.rsvpCardTheme)),
    headingFont: tmpl.fonts.heading,
    photoUrl,
    photoPosition: cardPhotoPosition(inv, photoUrl),
    photoShape: inv.photoShape || tmpl.styles.photoShape,
    borderStyle: inv.borderStyle || tmpl.styles.borderStyle,
    parentsText: inv.parentsText?.trim() || "Com a bênção de Deus",
    parentRows,
    welcomeText: inv.welcomeText?.trim() || "",
    eventTitle: inv.eventTitle?.trim() || "",
    showChildrenLine: parentRows.length > 0,
    coupleNames: cardNamesLine(inv),
    dateText: inv.eventDate ? formatDateBeautifully(inv.eventDate) : "",
    programme: getCardProgramme(inv),
  };
}

/**
 * The line under the card's headline: the couple's names, or on a birthday
 * the age ("Faz 1 ano"), since its headline is already the name (the
 * invitation shows it the same way). Empty rather than the name twice.
 */
function cardNamesLine(inv: Parameters<typeof invitationNames>[0] & { eventTitle?: string | null; honoreeAge?: number | null }): string {
  if (!isBirthday(inv)) return invitationNames(inv);
  const age = ageLabel(inv.honoreeAge);
  if (age) return `Faz ${age}`;
  const name = invitationNames(inv);
  return name === inv.eventTitle?.trim() ? "" : name;
}
