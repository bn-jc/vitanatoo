import type { Invitation } from "@/lib/invitations";
import { buildInviteImageData } from "@/lib/invite-image";
import { buildRsvpCardData, resolveRsvpCardStyle } from "@/lib/rsvp-card";
import { renderWhatsAppBanner } from "@/lib/whatsapp-banner-render";

/**
 * The header images of the Meta templates that have one, drawn per guest
 * (src/lib/whatsapp-banner-render.tsx): the invitation and the
 * confirmation reply.
 */

function bareLink(siteUrl: string, inv: Pick<Invitation, "slug">, guestSlug: string | null | undefined): string {
  const host = siteUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  return guestSlug && inv.slug ? `${host}/${inv.slug}/${guestSlug}` : host;
}

/** The invitation's header: the guest's image invite, laid out wide. */
export async function renderInviteHeader(
  inv: Invitation,
  guest: { name: string; count: number; attendingCount?: number | null; slug?: string | null },
  options: { siteUrl: string; table?: { name: string; capacity: number; seated: number } | null },
): Promise<Buffer> {
  // Always the card's look: the seal style has no wide layout.
  const data = buildInviteImageData(inv, guest, { ...options, style: "card" });
  if (data.style !== "card") throw new Error("unreachable");
  return renderWhatsAppBanner(data.card, { ...data.invite, linkLabel: "Confirme em" });
}

/** The confirmation reply's header: the confirmation card, laid out wide. */
export async function renderConfirmationHeader(
  inv: Invitation,
  guest: { name: string; slug?: string | null },
  peopleComing: number,
  siteUrl: string,
): Promise<Buffer> {
  const style = resolveRsvpCardStyle(inv.rsvpCardStyle);
  const count = Math.max(1, peopleComing);
  const card = buildRsvpCardData(inv, { name: guest.name, count }, style === "none" ? "framed" : style);
  return renderWhatsAppBanner(card, {
    pill: `Presença confirmada · ${count} ${count === 1 ? "pessoa" : "pessoas"}`,
    details: "",
    link: bareLink(siteUrl, inv, guest.slug),
    linkLabel: "Convite em",
  });
}
