import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession, checkOwnership } from "@/lib/apiAuth";
import { sanitizeObject } from "@/lib/sanitize";
import { logError } from "@/lib/logger";
import { guestbookInvitationIds } from "@/lib/guestbook-sharing";

/**
 * "Aprovar todas" in the guestbook: approves every given message (or every
 * message still waiting, with no `messageIds`) of one invitation, in one
 * request. Only that invitation's own messages are touched, or, when its mural
 * is shared, those of the invitations it's shared with.
 */
export async function POST(req: Request) {
  const { session, response: sessionError } = await requireSession();
  if (sessionError) return sessionError;

  try {
    const { invitationId, messageIds } = sanitizeObject(await req.json());
    if (!invitationId) return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });
    if (messageIds !== undefined && (!Array.isArray(messageIds) || !messageIds.every((m) => typeof m === "string"))) {
      return NextResponse.json({ error: "messageIds inválido." }, { status: 400 });
    }

    const invitation = await prisma.invitation.findUnique({ where: { id: invitationId } });
    const ownershipError = checkOwnership(invitation?.userId, session);
    if (ownershipError) return ownershipError;

    // A shared mural (Invitation.shareGuestbook) approves the other sharing
    // invitations' messages too, as its Mural page lists them all.
    const ids = await guestbookInvitationIds(invitation!, { publishedOnly: false });
    const result = await prisma.message.updateMany({
      where: { invitationId: ids.length === 1 ? ids[0] : { in: ids }, approved: false, ...(messageIds ? { id: { in: messageIds as string[] } } : {}) },
      data: { approved: true },
    });
    return NextResponse.json({ updated: result.count });
  } catch (error) {
    logError("Approve messages", error);
    return NextResponse.json({ error: "Erro ao aprovar as mensagens." }, { status: 500 });
  }
}
