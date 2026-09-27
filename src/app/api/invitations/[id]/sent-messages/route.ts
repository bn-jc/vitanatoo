import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { normalizeSendStatus } from "@/lib/sent-message-status";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    // 1. Session & Auth Check
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }

    // 2. Fetch invitation to check existence & ownership
    const invitation = await prisma.invitation.findUnique({
      where: { id },
    });

    if (!invitation) {
      return NextResponse.json({ error: "Convite não encontrado." }, { status: 404 });
    }

    if (invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }

    // 3. Query all sent messages logs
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
