import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(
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

    // 2. Fetch Guest and associated Invitation
    const guest = await prisma.guest.findUnique({
      where: { id },
      include: { invitation: true },
    });

    if (!guest) {
      return NextResponse.json({ error: "Convidado não encontrado." }, { status: 404 });
    }

    // 3. Ownership Verification
    if (guest.invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }

    // Parse payload to determine channel
    const body = await req.json().catch(() => ({}));
    const channel = body.channel === "SMS" ? "SMS" : "WHATSAPP";
    const messageText = body.message || "";

    // Log client-initiated share (both SMS and WhatsApp)
    await prisma.sentMessage.create({
      data: {
        guestId: guest.id,
        invitationId: guest.invitationId,
        channel: channel,
        recipient: guest.phone || "n/a",
        message: messageText,
        status: "SENT",
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: "Erro interno do servidor ao processar a notificação." },
      { status: 500 }
    );
  }
}
