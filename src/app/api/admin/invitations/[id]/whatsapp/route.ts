import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { logError, logInfo } from "@/lib/logger";

const MAX_WHATSAPP_GUESTS = 5000;

/**
 * The admin approves an invitation's WhatsApp sending, with how many guests
 * it may reach (`limit`, 1–5000), or withdraws it (`limit: null`). See
 * src/lib/whatsapp-allowance.ts.
 */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const limit = body?.limit;
  if (!(limit === null || (Number.isInteger(limit) && limit >= 1 && limit <= MAX_WHATSAPP_GUESTS))) {
    return NextResponse.json({ error: `Escreva um número de convidados entre 1 e ${MAX_WHATSAPP_GUESTS}.` }, { status: 400 });
  }
  try {
    const found = await prisma.invitation.findUnique({ where: { id }, select: { id: true } });
    if (!found) return NextResponse.json({ error: "Convite não encontrado." }, { status: 404 });
    await prisma.invitation.update({ where: { id }, data: { whatsappGuestLimit: limit } });
    logInfo("Admin", limit === null ? `WhatsApp retirado ao convite ${id}.` : `WhatsApp aprovado no convite ${id} para ${limit} convidados.`);
    return NextResponse.json({ whatsappGuestLimit: limit });
  } catch (error) {
    logError("Admin WhatsApp approval", error);
    return NextResponse.json({ error: "Erro ao guardar a aprovação." }, { status: 500 });
  }
}
