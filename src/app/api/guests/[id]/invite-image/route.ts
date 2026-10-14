import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { toClientInvitation } from "@/lib/db-utils";
import { buildInviteImageData, GUEST_FOR_INVITE_IMAGE, seatedAtTableWhere } from "@/lib/invite-image";
import { seatsTaken } from "@/lib/guests/attending";
import { renderInviteImage } from "@/lib/invite-image-render";
import { pngToPdf } from "@/lib/png-to-pdf";
import { getSiteUrl } from "@/lib/site-url";
import { logError } from "@/lib/logger";

/**
 * GET /api/guests/[id]/invite-image?format=png|pdf — owner-only: the guest's
 * invitation as one image (src/lib/invite-image.ts), the same one WhatsApp
 * messages can carry, to save, print or send on another way. `png` (the
 * default) is the image, `pdf` an A4 page with it centred; `inline=1` shows
 * it in the browser (the guest drawer's preview) instead of downloading it.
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
      () => prisma.guest.findUnique({ where: { id }, include: GUEST_FOR_INVITE_IMAGE }),
      (g) => g.invitation.userId
    );
    if (response) return response;

    const seated = guest.table
      ? seatsTaken(await prisma.guest.findMany({ where: seatedAtTableWhere(guest.table.id), select: { status: true, count: true, attendingCount: true } }))
      : 0;
    const png = await renderInviteImage(buildInviteImageData(
      toClientInvitation(guest.invitation),
      guest,
      { siteUrl: getSiteUrl(), table: guest.table ? { ...guest.table, seated } : null },
    ));
    const body = format === "pdf" ? pngToPdf(png, `Convite — ${guest.name}`) : png;
    const fileName = `convite-${guest.slug || "convidado"}.${format}`;

    return new Response(new Uint8Array(body), {
      headers: {
        "Content-Type": format === "pdf" ? "application/pdf" : "image/png",
        "Content-Disposition": `${disposition}; filename="${fileName.replace(/[^\w.-]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    logError("Invite Image Download", error);
    return NextResponse.json({ error: "Error rendering the invite image" }, { status: 500 });
  }
}
