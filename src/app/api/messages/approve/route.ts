import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession, checkOwnership } from "@/lib/apiAuth";
import { sanitizeObject } from "@/lib/sanitize";
import { logError } from "@/lib/logger";

/**
 * "Aprovar todas" in the guestbook: approves every given message (or every
 * message still waiting, with no `messageIds`) of one invitation, in one
 * request. Only that invitation's own messages are touched.
 */
export async function POST(req: Request) {
  const { session, response: sessionError } = await requireSession();
  if (sessionError) return sessionError;

  try {
    const { invitationId, messageIds } = sanitizeObject(await req.json());
    // A plain id only: an object here ({ "not": "" }) would reach Prisma as
    // a filter instead of a value, and updateMany would match other invitations.
    if (!invitationId || typeof invitationId !== "string") return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });
    if (messageIds !== undefined && (!Array.isArray(messageIds) || !messageIds.every((m) => typeof m === "string"))) {
      return NextResponse.json({ error: "messageIds inválido." }, { status: 400 });
    }

    const invitation = await prisma.invitation.findUnique({ where: { id: invitationId } });
    const ownershipError = checkOwnership(invitation?.userId, session);
    if (ownershipError) return ownershipError;

    const result = await prisma.message.updateMany({
      where: { invitationId, approved: false, ...(messageIds ? { id: { in: messageIds as string[] } } : {}) },
      data: { approved: true },
    });
    return NextResponse.json({ updated: result.count });
  } catch (error) {
    logError("Approve messages", error);
    return NextResponse.json({ error: "Erro ao aprovar as mensagens." }, { status: 500 });
  }
}
