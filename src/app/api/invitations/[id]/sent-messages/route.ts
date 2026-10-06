import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { normalizeSendStatus } from "@/lib/sent-message-status";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const { response } = await requireOwnedEntity(
      () => prisma.invitation.findUnique({ where: { id }, select: { userId: true } }),
      (inv) => inv.userId
    );
    if (response) return response;

    const sentMessages = await prisma.sentMessage.findMany({
      where: { invitationId: id },
      include: {
        guest: {
          select: {
            name: true,
            phone: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(sentMessages.map(m => ({ ...m, status: normalizeSendStatus(m.status) })));
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao buscar o histórico de envios." },
      { status: 500 }
    );
  }
}
