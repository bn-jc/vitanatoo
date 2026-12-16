import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { toClientInvitation } from "@/lib/db-utils";
import { GUEST_FOR_INVITE_IMAGE, seatedAtTableWhere } from "@/lib/invite-image";
import { seatsTaken } from "@/lib/guests/attending";
import { getSiteUrl } from "@/lib/site-url";
import { logError } from "@/lib/logger";
import { guestMessageTemplate } from "@/lib/whatsapp-guest-template";
import { renderInviteHeader } from "@/lib/whatsapp-header-image";
import { guestPath } from "@/lib/customer-handle";

/**
 * GET /api/guests/[id]/whatsapp-preview — owner-only: what a WhatsApp from
 * the Messages tab would send this guest right now (the same choice
 * POST /api/guests/[id]/notify makes): `{ template: { name, preview,
 * imageHeader } }`, or `{ template: null }` for a guest who declined.
 * `?image=1` returns the template's header image instead, as a PNG.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const wantsImage = new URL(req.url).searchParams.get("image") === "1";

  try {
    const { entity: guest, response } = await requireOwnedEntity(
      () => prisma.guest.findUnique({ where: { id }, include: GUEST_FOR_INVITE_IMAGE }),
      (g) => g.invitation.userId
    );
    if (response) return response;

    const template = await guestMessageTemplate(guest, `${getSiteUrl()}${guestPath(guest.invitation, guest.slug)}`);
    if (!wantsImage) {
      return NextResponse.json({ template: template && { name: template.name, preview: template.preview, imageHeader: template.imageHeader } });
    }
    if (!template?.imageHeader) return NextResponse.json({ error: "Esta mensagem não leva imagem." }, { status: 404 });

    const seated = guest.table
      ? seatsTaken(await prisma.guest.findMany({ where: seatedAtTableWhere(guest.table.id), select: { status: true, count: true, attendingCount: true } }))
      : 0;
    const png = await renderInviteHeader(
      toClientInvitation(guest.invitation),
      guest,
      { siteUrl: getSiteUrl(), table: guest.table ? { ...guest.table, seated } : null },
    );
    return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store" } });
  } catch (error) {
    logError("WhatsApp Preview", error);
    return NextResponse.json({ error: "Erro ao preparar a pré-visualização." }, { status: 500 });
  }
}
