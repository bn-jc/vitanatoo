import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { sendWhatsApp, sendWhatsAppImage, type WhatsAppResult } from "@/lib/whatsapp";
import { toClientInvitation } from "@/lib/db-utils";
import { buildInviteImageData, GUEST_FOR_INVITE_IMAGE, seatedAtTableWhere } from "@/lib/invite-image";
import { seatsTaken } from "@/lib/guests/attending";
import { renderInviteImage } from "@/lib/invite-image-render";
import { getSiteUrl } from "@/lib/site-url";
import { logError } from "@/lib/logger";
import { forwardFailedToCouple } from "@/lib/whatsapp-couple-fallback";
import { sendPaced, WhatsAppBusyError } from "@/lib/whatsapp-lane";

/**
 * The longest a send waits for its turn in the shared WhatsApp line before
 * answering 429, so the request stays well inside a proxy's timeout (e.g.
 * Cloudflare's 100s). The browser waits retryAfterMs and tries again.
 */
const MAX_TURN_WAIT_MS = 60_000;

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const { entity: guest, response } = await requireOwnedEntity(
      () => prisma.guest.findUnique({ where: { id }, include: GUEST_FOR_INVITE_IMAGE }),
      (g) => g.invitation.userId
    );
    if (response) return response;

    // Parse payload to determine channel
    const body = await req.json().catch(() => ({}));
    const channel = body.channel === "MANUAL" ? "MANUAL" : "WHATSAPP";
    const messageText = body.message || "";
    // Attach the guest's image invite, with the text as its caption.
    const withImage = body.withImage === true;

    let messageId: string | undefined;

    if (channel === "WHATSAPP") {
      // Any failure drawing or sending the image falls back to the plain
      // text, so the message still goes out.
      let image: Buffer | null = null;
      const fileName = `convite-${guest.slug || "convidado"}.png`;
      if (withImage) {
        try {
          const seated = guest.table
            ? seatsTaken(await prisma.guest.findMany({ where: seatedAtTableWhere(guest.table.id), select: { status: true, count: true, attendingCount: true } }))
            : 0;
          image = await renderInviteImage(buildInviteImageData(
            toClientInvitation(guest.invitation),
            guest,
            { siteUrl: getSiteUrl(), table: guest.table ? { ...guest.table, seated } : null },
          ));
        } catch (imageError) {
          logError("Invite Image", imageError);
        }
      }
      // In its turn in the shared line, a gap after any other send to guests
      // (another tab's bulk send, an RSVP reply, the automatic messages).
      let result: WhatsAppResult;
      try {
        result = await sendPaced(async () => {
          let sent: WhatsAppResult | null = null;
          if (image) {
            try {
              sent = await sendWhatsAppImage({ recipient: guest.phone || "", image, caption: messageText, fileName });
            } catch (imageError) {
              logError("Invite Image", imageError);
            }
          }
          return sent?.success ? sent : sendWhatsApp({ recipient: guest.phone || "", message: messageText });
        }, { maxWaitMs: MAX_TURN_WAIT_MS });
      } catch (error) {
        if (!(error instanceof WhatsAppBusyError)) throw error;
        // Nothing was sent: the browser tries again after retryAfterMs.
        return NextResponse.json(
          { error: "O WhatsApp está a enviar outras mensagens. Tenta de novo daqui a pouco.", retryAfterMs: error.retryAfterMs },
          { status: 429, headers: { "Retry-After": String(Math.ceil(error.retryAfterMs / 1000)) } },
        );
      }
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
        // So the invite still reaches them: the couple get it to forward by hand.
        await forwardFailedToCouple({
          couplePhonesJson: guest.invitation.countdownRecipientPhones,
          guestName: guest.name,
          guestPhone: guest.phone,
          kind: "INVITE",
          message: messageText,
          image: image ? { data: image, fileName } : null,
          notOnWhatsApp: result.notOnWhatsApp,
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
