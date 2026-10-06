import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { sendWhatsApp } from "@/lib/whatsapp";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const { entity: guest, response } = await requireOwnedEntity(
      () => prisma.guest.findUnique({ where: { id }, include: { invitation: true } }),
      (g) => g.invitation.userId
    );
    if (response) return response;

    // Parse payload to determine channel
    const body = await req.json().catch(() => ({}));
    const channel = body.channel === "MANUAL" ? "MANUAL" : "WHATSAPP";
    const messageText = body.message || "";

    let messageId: string | undefined;

    if (channel === "WHATSAPP") {
      const result = await sendWhatsApp({ recipient: guest.phone || "", message: messageText });
      if (!result.success) {
        await prisma.sentMessage.create({
          data: {
            guestId: guest.id,
            invitationId: guest.invitationId,
            channel,
            recipient: guest.phone || "n/a",
            message: messageText,
            status: "FAILED",
          }
        });
        return NextResponse.json({ error: "Falha ao enviar mensagem via WhatsApp." }, { status: 502 });
      }
      messageId = result.messageId;
    }

    // Log the (now actually dispatched, for WhatsApp) message
    await prisma.sentMessage.create({
      data: {
        guestId: guest.id,
        invitationId: guest.invitationId,
        channel: channel,
        recipient: guest.phone || "n/a",
        message: messageText,
        status: "SENT", // a failed send returned above with its own FAILED row
        messageId,
      }
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Erro interno do servidor ao processar a notificação." },
      { status: 500 }
    );
  }
}
