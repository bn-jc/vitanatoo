import type { Invitation, InviteColors } from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";
import { resolveInviteColors } from "@/lib/invite-colors";
import { coupleInitials, formatCoupleFirstNames, inCoupleOrder } from "@/lib/couple-names";
import { coverEventLabel, invitationType, isBirthday } from "@/lib/invitation-types";
import { getShortPartySizeText } from "@/lib/date-utils";
import { formatRsvpDeadline, getRsvpDeadline } from "@/lib/rsvp-deadline";
import { peopleComing } from "@/lib/guests/attending";
import { guestPath } from "@/lib/customer-handle";
import { stripFormatting } from "@/lib/richText";

/**
 * The image invite's "seal" style (Invitation.inviteImageStyle "seal", see
 * src/lib/invite-image.ts): its own design rather than the confirmation
 * card's. This module decides *what* goes on it; drawing it is
 * src/lib/invite-image-seal-render.tsx, with the same renderer, fonts and PDF
 * page as the confirmation card.
 *
 * It uses the invitation's own optional extras where the couple turned them
 * on (verse, "como chegar" notes, their note, the seat map) and always shows
 * the guest's name, the date, the programme and where to confirm.
 */

const WEEKDAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

/** How many programme moments fit on the image; the rest is "e mais N momentos". */
export const MAX_IMAGE_MOMENTS = 4;
/** The couple's note is cut to this on the image (the invite shows it whole). */
export const MAX_IMAGE_NOTE = 140;

export interface InviteImageMoment {
  time: string;
  title: string;
  /** Place, then its "como chegar" note when there's one. */
  place: string;
}

export interface InviteImageTable {
  name: string;
  /** Chairs to draw, only with the seat map on. */
  seats?: { capacity: number; seated: number; mine: number };
}

export interface SealInviteData {
  colors: InviteColors;
  /** Template heading font: one of the families bundled in rsvp-card-render. */
  headingFont: string;
  initials: string[];
  /** [first, second] in the couple's chosen order; a birthday has only the first. */
  names: [string, string];
  /** The line above the names: "O CASAMENTO DE" / "O ANIVERSÁRIO DE". */
  eventLabel: string;
  guestName: string;
  /** "Válido para 3 pessoas", or null for one person. */
  partySize: string | null;
  /** The date as three tiles, or null without a date. */
  date: { weekday: string; day: string; month: string; year: string } | null;
  verse: { text: string; ref: string } | null;
  moments: InviteImageMoment[];
  /** Moments left off the image. */
  moreMoments: number;
  /** One place for the whole day, when there's no programme to list. */
  venue: string;
  /** Only once the guest can see their table on the invite. */
  table: InviteImageTable | null;
  note: string | null;
  /** Where to confirm, without the "https://" — e.g. "casamento.vitana.rsvp/sabado/ana-yeuejhjs". */
  link: string;
  /** "Confirme até 30 de setembro", when the couple set a deadline. */
  deadline: string | null;
}

/** "2027-10-09T…" → its calendar day, read from the date part like formatDateBeautifully(). */
export function dateTiles(eventDate: string | null | undefined): SealInviteData["date"] {
  const match = eventDate?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const date = new Date(year, month, day);
  if (Number.isNaN(date.getTime())) return null;
  return { weekday: WEEKDAYS[date.getDay()], day: String(day).padStart(2, "0"), month: MONTHS[month], year: String(year) };
}

/** True once the guest can see their table on the invite (SeatingRevealButton's rule). */
export function isTableRevealed(inv: Pick<Invitation, "showSeating" | "seatingRevealDate">, now: Date = new Date()): boolean {
  if (!inv.showSeating) return false;
  return !inv.seatingRevealDate || now >= new Date(inv.seatingRevealDate);
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

export function buildSealInviteData(
  inv: Invitation,
  guest: { name: string; count: number; attendingCount?: number | null; slug?: string | null },
  options: {
    /** This instance's own address (getSiteUrl()). */
    siteUrl: string;
    /** The guest's table, with how many people sit there (non-declined). */
    table?: { name: string; capacity: number; seated: number } | null;
    now?: Date;
  },
): SealInviteData {
  const tmpl = getTemplate(inv.templateId || "vitana");
  const items = inv.showProgram ? (inv.programItems ?? []).filter((i) => i.time?.trim() || i.title?.trim()) : [];
  const moments = items.slice(0, MAX_IMAGE_MOMENTS).map((i) => ({
    time: i.time?.trim() || "",
    title: i.title?.trim() || "",
    place: [i.location?.trim(), i.directions?.trim()].filter(Boolean).join(" · "),
  }));
  const [first, second] = inCoupleOrder(inv.groomName?.trim() || "", inv.brideName?.trim() || "", inv.nameOrder);
  // Their chairs on the seat map: as many as are coming.
  const count = Math.max(1, peopleComing(guest));
  const table = options.table && isTableRevealed(inv, options.now)
    ? {
        name: options.table.name,
        seats: inv.showSeatMap ? { capacity: options.table.capacity, seated: options.table.seated, mine: count } : undefined,
      }
    : null;
  const path = guest.slug && inv.slug ? guestPath(inv, guest.slug) : "";
  const deadline = getRsvpDeadline(inv);
  const verse = inv.verseText?.trim();
  const note = stripFormatting(inv.coupleNote ?? "").trim() || undefined;

  return {
    // An image can't follow each guest's light/dark setting; it uses the
    // invitation's light colours, like the confirmation card's default.
    colors: resolveInviteColors(inv, tmpl, "light"),
    headingFont: tmpl.fonts.heading,
    initials: coupleInitials(inv),
    names: isBirthday(inv)
      ? [formatCoupleFirstNames(inv), ""]
      : [first.split(/\s+/)[0] || first, second.split(/\s+/)[0] || second],
    eventLabel: coverEventLabel(invitationType(inv)),
    guestName: guest.name.trim(),
    partySize: getShortPartySizeText(count),
    date: dateTiles(inv.eventDate),
    verse: verse ? { text: truncate(verse, 120), ref: inv.verseRef?.trim() || "" } : null,
    moments,
    moreMoments: Math.max(0, items.length - moments.length),
    venue: inv.location?.trim() || "",
    table,
    note: note ? truncate(note, MAX_IMAGE_NOTE) : null,
    link: `${options.siteUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}${path}`,
    deadline: deadline ? `Confirme até ${formatRsvpDeadline(deadline.date)}` : null,
  };
}
