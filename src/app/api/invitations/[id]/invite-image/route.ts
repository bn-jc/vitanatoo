import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { toClientInvitation } from "@/lib/db-utils";
import { buildInviteImageData, resolveInviteImageStyle } from "@/lib/invite-image";
import { renderInviteImage } from "@/lib/invite-image-render";
import { getSiteUrl } from "@/lib/site-url";
import { logError } from "@/lib/logger";

/** Sample guest for the preview: a typical couple's line, two people. */
const PREVIEW_GUEST = { name: "Nome do Convidado e esposa", count: 2, slug: "nome-do-convidado" };

/**
 * GET /api/invitations/[id]/invite-image?style=card|seal — owner-only preview
 * of the image invite (shown in Settings next to "Convite em imagem"), for a
 * sample guest with no table. Renders the saved invitation, so it reflects
 * changes once autosaved; `style` comes from the request so the picker's
 * current choice shows straight away (missing = the saved one).
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const requested = new URL(req.url).searchParams.get("style");
  try {
    const { entity: invitation, response } = await requireOwnedEntity(
      () => prisma.invitation.findUnique({ where: { id } }),
      (inv) => inv.userId
    );
    if (response) return response;

    const png = await renderInviteImage(buildInviteImageData(toClientInvitation(invitation), PREVIEW_GUEST, { siteUrl: getSiteUrl(), style: requested ? resolveInviteImageStyle(requested) : undefined }));
    return new Response(new Uint8Array(png), {
      headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    logError("Invite Image Preview", error);
    return NextResponse.json({ error: "Error rendering the invite image" }, { status: 500 });
  }
}
