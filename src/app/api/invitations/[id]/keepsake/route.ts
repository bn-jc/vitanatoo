import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { toClientInvitation } from "@/lib/db-utils";
import { guestbookInvitationIds } from "@/lib/guestbook-sharing";
import { buildKeepsakeData } from "@/lib/keepsake";
import { renderKeepsakePdf } from "@/lib/keepsake-render";
import { keepsakeRefusal } from "@/lib/plan-limits";
import { slugifyName } from "@/lib/slug";
import { logError } from "@/lib/logger";

/**
 * GET /api/invitations/[id]/keepsake — owner-only: the whole invitation as
 * an A4 PDF in its own look, to keep or print (src/lib/keepsake.ts): its
 * opening, programme, story, photos, closing and every approved message on
 * its mural (a shared mural's too, as the owner's Mural page lists them).
 * Sections the invitation hides are left out, but the messages are always
 * in: a mural turned off after the day still holds them.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const { entity: invitation, response } = await requireOwnedEntity(
      () => prisma.invitation.findUnique({ where: { id } }),
      (inv) => inv.userId
    );
    if (response) return response;

    const refused = keepsakeRefusal(invitation);
    if (refused) return NextResponse.json(refused, { status: 403 });

    const ids = await guestbookInvitationIds(invitation, { publishedOnly: false });
    const messages = await prisma.message.findMany({
      where: { invitationId: { in: ids }, approved: true },
      orderBy: { createdAt: "asc" },
      select: { author: true, content: true, createdAt: true },
    });

    const data = buildKeepsakeData(toClientInvitation(invitation), messages);
    const pdf = await renderKeepsakePdf(data);
    const fileName = `convite-${slugifyName(data.title, invitation.slug || "lembranca")}.pdf`;

    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName.replace(/[^\w.-]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    logError("Keepsake PDF", error);
    return NextResponse.json({ error: "Error making the PDF" }, { status: 500 });
  }
}
