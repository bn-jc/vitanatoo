import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession, checkOwnership } from "@/lib/apiAuth";
import { sanitizeObject } from "@/lib/sanitize";

/**
 * Moves many guests into one group (or out of any group, with
 * `groupId: null`) in a single request — the guest list's bulk bar.
 * Only guests of this invitation are touched, and the group must be one of
 * this invitation's own.
 */
export async function POST(req: Request) {
  const { session, response: sessionError } = await requireSession();
  if (sessionError) return sessionError;

  try {
    const data = sanitizeObject(await req.json());
    const { invitationId, guestIds } = data;
    const groupId: string | null = data.groupId ? String(data.groupId) : null;

    if (!invitationId) return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });
    if (!Array.isArray(guestIds) || guestIds.length === 0 || !guestIds.every((g) => typeof g === "string")) {
      return NextResponse.json({ error: "Nenhum convidado selecionado." }, { status: 400 });
    }

    const invitation = await prisma.invitation.findUnique({ where: { id: invitationId } });
    const ownershipError = checkOwnership(invitation?.userId, session);
    if (ownershipError) return ownershipError;

    if (groupId) {
      const group = await prisma.guestGroup.findUnique({ where: { id: groupId } });
      if (!group || group.invitationId !== invitationId) {
        return NextResponse.json({ error: "Grupo inválido." }, { status: 400 });
      }
    }

    const result = await prisma.guest.updateMany({
      where: { id: { in: guestIds }, invitationId },
      data: { groupId },
    });
    return NextResponse.json({ updated: result.count });
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
