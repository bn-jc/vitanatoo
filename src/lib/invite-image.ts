import type { Invitation } from "@/lib/invitations";
import { buildRsvpCardData, resolveRsvpCardStyle, type RsvpCardData } from "@/lib/rsvp-card";
import { formatRsvpDeadline, getRsvpDeadline } from "@/lib/rsvp-deadline";
import type { InviteCardExtras } from "@/lib/rsvp-card-render";
import { buildSealInviteData, isTableRevealed, type SealInviteData } from "@/lib/invite-image-seal";
import { peopleComing } from "@/lib/guests/attending";

export { isTableRevealed };

/**
 * The invitation as one image per guest, to send on WhatsApp with their link
 * or to print (the "convite em imagem"), in the style the couple picks
 * (`Invitation.inviteImageStyle`):
 *
 * - `card` (the default): the confirmation card itself (src/lib/rsvp-card.ts)
 *   — same photo, frame, names, colours, programme, style and theme — so the
 *   two images a guest gets look alike. Only the bottom differs: an
 *   "invitation" pill instead of "Presença confirmada", and where to confirm
 *   (with their table, once revealed, and the RSVP deadline). Drawn by
 *   renderCard() in src/lib/rsvp-card-render.tsx, which without these extras
 *   draws the confirmation card exactly as always.
 * - `seal`: its own design — a dark arched panel with the couple's initials in
 *   a wax seal (src/lib/invite-image-seal.ts).
 */

export const INVITE_IMAGE_STYLES = ["card", "seal"] as const;
export type InviteImageStyle = (typeof INVITE_IMAGE_STYLES)[number];

/** Unknown/missing values fall back to the default, "card". */
export function resolveInviteImageStyle(value: unknown): InviteImageStyle {
  return value === "seal" ? "seal" : "card";
}

export type InviteImageData =
  | { style: "card"; card: RsvpCardData; invite: InviteCardExtras }
  | { style: "seal"; seal: SealInviteData };

/** "Convite pessoal" for one person, "Convite · válido para 3 pessoas" for more. */
export function invitePill(count: number): string {
  return count > 1 ? `Convite · válido para ${count} pessoas` : "Convite pessoal";
}

export function buildInviteImageData(
  inv: Invitation,
  guest: { name: string; count: number; attendingCount?: number | null; slug?: string | null },
  options: {
    /** This instance's own address (getSiteUrl()). */
    siteUrl: string;
    /** The guest's table, with how many people sit there (non-declined) for the seal style's seat map. */
    table?: { name: string; capacity: number; seated: number } | null;
    now?: Date;
    /** Overrides inv.inviteImageStyle (the Settings preview, before autosave). */
    style?: InviteImageStyle;
  },
): InviteImageData {
  const style = options.style ?? resolveInviteImageStyle(inv.inviteImageStyle);
  if (style === "seal") return { style, seal: buildSealInviteData(inv, guest, options) };

  const count = Math.max(1, peopleComing(guest));
  // The card's own style; with the confirmation card turned off ("none") it's
  // the framed one, as when the owner prints a card.
  const savedStyle = resolveRsvpCardStyle(inv.rsvpCardStyle);
  const card = buildRsvpCardData(inv, { name: guest.name, count }, savedStyle === "none" ? "framed" : savedStyle);
  const deadline = getRsvpDeadline(inv);
  const tableName = options.table?.name?.trim();
  const table = tableName && isTableRevealed(inv, options.now) ? `Mesa ${tableName}` : null;
  const path = guest.slug && inv.slug ? `/${inv.slug}/${guest.slug}` : "";
  return {
    style,
    card,
    invite: {
      pill: invitePill(count),
      details: [table, deadline ? `Confirme até ${formatRsvpDeadline(deadline.date)}` : null].filter(Boolean).join(" · "),
      link: `${options.siteUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}${path}`,
    },
  };
}

/**
 * Prisma query pieces shared by the routes that draw a guest's image invite
 * (GET /api/guests/[id]/invite-image, POST /api/guests/[id]/notify): the
 * guest with their invitation and table. The people at that table are a
 * separate count (`seatedAtTableWhere`).
 */
export const GUEST_FOR_INVITE_IMAGE = { invitation: true, table: true } as const;

/** Guests at `tableId` who haven't declined — summed by party size for the seat map. */
export function seatedAtTableWhere(tableId: string) {
  return { tableId, status: { not: "DECLINED" } };
}
