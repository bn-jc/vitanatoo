import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { toClientInvitation } from "@/lib/db-utils";
import { buildRsvpCardData, resolveRsvpCardStyle } from "@/lib/rsvp-card";
import { renderRsvpCard } from "@/lib/rsvp-card-render";
import { pngToPdf } from "@/lib/png-to-pdf";
import { logError } from "@/lib/logger";
import { peopleComing } from "@/lib/guests/attending";

/**
 * GET /api/guests/[id]/rsvp-card?format=png|pdf — owner-only: a guest's
 * personalised confirmation card (the same image their WhatsApp confirmation
 * carries), for the owner to print or send on themselves. `png` (the default)
 * is the photo, `pdf` an A4 page with the card centred. `inline=1` shows it in
 * the browser instead of downloading it (the guest drawer's preview links
 * there).
 *
 * Guests never download it themselves: they get it on WhatsApp when they
 * confirm, or from the couple. Any guest's card can be printed, whatever their
 * answer (e.g. someone who confirmed by phone); with the card turned off
 * ("none") it's the framed one.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const query = new URL(req.url).searchParams;
  const format = query.get("format") === "pdf" ? "pdf" : "png";
  const disposition = query.get("inline") === "1" ? "inline" : "attachment";

  try {
    const { entity: guest, response } = await requireOwnedEntity(
      () => prisma.guest.findUnique({ where: { id }, include: { invitation: true } }),
      (g) => g.invitation.userId
    );
    if (response) return response;

    const savedStyle = resolveRsvpCardStyle(guest.invitation.rsvpCardStyle);
    const style = savedStyle === "none" ? "framed" : savedStyle;
    const png = await renderRsvpCard(
      buildRsvpCardData(toClientInvitation(guest.invitation), { name: guest.name, count: peopleComing(guest) }, style)
    );
    const body = format === "pdf" ? pngToPdf(png, `Convite — ${guest.name}`) : png;
    const fileName = `convite-${guest.slug || "confirmado"}.${format}`;

    return new Response(new Uint8Array(body), {
      headers: {
        "Content-Type": format === "pdf" ? "application/pdf" : "image/png",
        "Content-Disposition": `${disposition}; filename="${fileName.replace(/[^\w.-]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    logError("RSVP Card Download", error);
    return NextResponse.json({ error: "Error rendering the card" }, { status: 500 });
  }
}
