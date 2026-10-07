import type { Invitation } from "@/lib/invitations";
import { buildRsvpCardData, resolveRsvpCardStyle, type RsvpCardData } from "@/lib/rsvp-card";
import { formatRsvpDeadline, getRsvpDeadline } from "@/lib/rsvp-deadline";
import type { InviteCardExtras } from "@/lib/rsvp-card-render";

/**
 * The invitation as one image per guest, to send on WhatsApp with their link
 * or to print (the "convite em imagem"). It *is* the confirmation card
 * (src/lib/rsvp-card.ts) — same photo, frame, names, colours, programme and
 * style (Invitation.rsvpCardStyle/rsvpCardTheme) — so the two images a guest
 * gets look alike. Only the bottom differs: an "invitation" pill instead of
 * "Presença confirmada", and where to confirm (with their table, once
 * revealed, and the RSVP deadline). Drawn by renderCard() in
 * src/lib/rsvp-card-render.tsx.
 */

export interface InviteImageData {
  card: RsvpCardData;
  invite: InviteCardExtras;
}

/** True once the guest can see their table on the invite (SeatingRevealButton's rule). */
export function isTableRevealed(inv: Pick<Invitation, "showSeating" | "seatingRevealDate">, now: Date = new Date()): boolean {
  if (!inv.showSeating) return false;
  return !inv.seatingRevealDate || now >= new Date(inv.seatingRevealDate);
}

/** "Convite pessoal" for one person, "Convite · válido para 3 pessoas" for more. */
export function invitePill(count: number): string {
  return count > 1 ? `Convite · válido para ${count} pessoas` : "Convite pessoal";
}

export function buildInviteImageData(
  inv: Invitation,
  guest: { name: string; count: number; slug?: string | null },
  options: {
    /** This instance's own address (getSiteUrl()). */
    siteUrl: string;
    /** The guest's table, if they have one. */
    tableName?: string | null;
    now?: Date;
  },
): InviteImageData {
  const count = Math.max(1, guest.count || 1);
  // The card's own style; with the confirmation card turned off ("none") it's
  // the framed one, as when the owner prints a card.
  const savedStyle = resolveRsvpCardStyle(inv.rsvpCardStyle);
  const card = buildRsvpCardData(inv, { name: guest.name, count }, savedStyle === "none" ? "framed" : savedStyle);
  const deadline = getRsvpDeadline(inv);
  const table = options.tableName?.trim() && isTableRevealed(inv, options.now) ? `Mesa ${options.tableName.trim()}` : null;
  const path = guest.slug && inv.slug ? `/${inv.slug}/${guest.slug}` : "";
  return {
    card,
    invite: {
      pill: invitePill(count),
      details: [table, deadline ? `Confirme até ${formatRsvpDeadline(deadline.date)}` : null].filter(Boolean).join(" · "),
      link: `${options.siteUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}${path}`,
    },
  };
}

/** The guest with their invitation and table, for the routes that draw a guest's image. */
export const GUEST_FOR_INVITE_IMAGE = { invitation: true, table: true } as const;
