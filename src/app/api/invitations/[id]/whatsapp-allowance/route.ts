import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { whatsAppAllowance } from "@/lib/whatsapp-allowance";
import { logError } from "@/lib/logger";

/** The owner's view of their WhatsApp approval (src/lib/whatsapp-allowance.ts): approved, the limit and guests used. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const { entity: invitation, response } = await requireOwnedEntity(
      () => prisma.invitation.findUnique({ where: { id }, select: { id: true, userId: true, whatsappGuestLimit: true } }),
      (inv) => inv.userId,
    );
    if (response) return response;
    return NextResponse.json(await whatsAppAllowance(invitation));
  } catch (error) {
    logError("WhatsApp allowance", error);
    return NextResponse.json({ error: "Erro ao carregar a aprovação do WhatsApp." }, { status: 500 });
  }
}
