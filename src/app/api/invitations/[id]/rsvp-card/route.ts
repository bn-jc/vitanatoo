import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { toClientInvitation } from "@/lib/db-utils";
import { buildRsvpCardData } from "@/lib/rsvp-card";
import { renderRsvpCard } from "@/lib/rsvp-card-render";
import { logError } from "@/lib/logger";

/** Sample guest for the preview: a typical couple's line, two people. */
const PREVIEW_GUEST = { name: "Nome do Convidado e esposa", count: 2 };

/**
 * GET /api/invitations/[id]/rsvp-card?style=framed|photo — owner-only
 * preview of the confirmation card a guest receives on WhatsApp (shown in
 * Settings next to the "Cartão de confirmação" choice), for a sample guest.
 * Renders the saved invitation, so it reflects changes once autosaved.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const style = new URL(req.url).searchParams.get("style") === "photo" ? "photo" : "framed";

  try {
    const { entity: invitation, response } = await requireOwnedEntity(
      () => prisma.invitation.findUnique({ where: { id } }),
      (inv) => inv.userId
    );
    if (response) return response;

    const png = await renderRsvpCard(buildRsvpCardData(toClientInvitation(invitation), PREVIEW_GUEST, style));
    return new Response(new Uint8Array(png), {
      headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    logError("RSVP Card Preview", error);
    return NextResponse.json({ error: "Error rendering the card" }, { status: 500 });
  }
}
