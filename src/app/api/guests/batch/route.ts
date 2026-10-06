import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession, checkOwnership } from "@/lib/apiAuth";
import { sanitizeObject } from "@/lib/sanitize";
import { logError } from "@/lib/logger";

const STATUSES = ["PENDING", "CONFIRMED", "DECLINED"];

/**
 * The guest list's bulk bar, in one request however many guests are
 * selected (it used to send one request per guest):
 *   { invitationId, guestIds, action: "status", status }
 *   { invitationId, guestIds, action: "table", tableId }   (null = no table)
 *   { invitationId, guestIds, action: "delete" }
 * Only this invitation's own guests are touched, and a table must be one of
 * its own. Responds with how many guests were changed.
 */
export async function POST(req: Request) {
  const { session, response: sessionError } = await requireSession();
  if (sessionError) return sessionError;

  try {
    const data = sanitizeObject(await req.json());
    const { invitationId, guestIds, action } = data;

    if (!invitationId) return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });
    if (!Array.isArray(guestIds) || guestIds.length === 0 || !guestIds.every((g) => typeof g === "string")) {
      return NextResponse.json({ error: "Nenhum convidado selecionado." }, { status: 400 });
    }

    const invitation = await prisma.invitation.findUnique({ where: { id: invitationId } });
    const ownershipError = checkOwnership(invitation?.userId, session);
    if (ownershipError) return ownershipError;

    const where = { id: { in: guestIds as string[] }, invitationId };

    if (action === "delete") {
      const result = await prisma.guest.deleteMany({ where });
      return NextResponse.json({ updated: result.count });
    }

    if (action === "status") {
      if (!STATUSES.includes(data.status)) {
        return NextResponse.json({ error: "Estado de confirmação inválido." }, { status: 400 });
      }
      const result = await prisma.guest.updateMany({ where, data: { status: data.status } });
      return NextResponse.json({ updated: result.count });
    }

    if (action === "table") {
      const tableId: string | null = data.tableId ? String(data.tableId) : null;
      if (tableId) {
        const table = await prisma.table.findUnique({ where: { id: tableId } });
        if (!table || table.invitationId !== invitationId) {
          return NextResponse.json({ error: "Mesa inválida." }, { status: 400 });
        }
      }
      const result = await prisma.guest.updateMany({ where, data: { tableId } });
      return NextResponse.json({ updated: result.count });
    }

    return NextResponse.json({ error: "Ação desconhecida." }, { status: 400 });
  } catch (error) {
    logError("Guest batch update", error);
    return NextResponse.json({ error: "Erro ao atualizar os convidados." }, { status: 500 });
  }
}
