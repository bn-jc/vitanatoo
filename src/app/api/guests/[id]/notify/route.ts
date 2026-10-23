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
import { isMetaWhatsAppConfigured, type WhatsAppTemplate } from "@/lib/whatsapp-meta";
import { guestMessageTemplate } from "@/lib/whatsapp-guest-template";
import { renderInviteHeader } from "@/lib/whatsapp-header-image";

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
    // With Meta's Cloud API the message goes as one of the couple's approved
    // templates, picked from the guest's state; the text typed in the
    // Messages tab only applies to Evolution API.
    let template: WhatsAppTemplate | null = null;
    if (channel === "WHATSAPP" && isMetaWhatsAppConfigured()) {
      template = await guestMessageTemplate(guest, `${getSiteUrl()}/${guest.invitation.slug}/${guest.slug}`);
      if (!template) {
        return NextResponse.json({ error: "Não há um modelo aprovado do WhatsApp para convidados que recusaram o convite." }, { status: 400 });
      }
    }
    const loggedText = template?.preview ?? messageText;

    if (channel === "WHATSAPP") {
      // Any failure drawing or sending the image falls back to the plain
      // text, so the message still goes out (with Meta, a template that
      // needs its image fails instead: it can't go without one).
      let result: WhatsAppResult | null = null;
      let image: Buffer | null = null;
      const fileName = `convite-${guest.slug || "convidado"}.png`;
      const seatedAtTable = async () => guest.table
        ? seatsTaken(await prisma.guest.findMany({ where: seatedAtTableWhere(guest.table.id), select: { status: true, count: true, attendingCount: true } }))
        : 0;
      if (template?.imageHeader) {
        try {
          image = await renderInviteHeader(
            toClientInvitation(guest.invitation),
            guest,
            { siteUrl: getSiteUrl(), table: guest.table ? { ...guest.table, seated: await seatedAtTable() } : null },
          );
        } catch (imageError) {
          logError("Invite Image", imageError);
        }
        result = image
          ? await sendWhatsAppImage({ recipient: guest.phone || "", image, caption: loggedText, fileName, template })
          : { success: false };
      } else if (template) {
        result = await sendWhatsApp({ recipient: guest.phone || "", message: loggedText, template });
      } else if (withImage) {
        try {
          image = await renderInviteImage(buildInviteImageData(
            toClientInvitation(guest.invitation),
            guest,
            { siteUrl: getSiteUrl(), table: guest.table ? { ...guest.table, seated: await seatedAtTable() } : null },
          ));
          result = await sendWhatsAppImage({ recipient: guest.phone || "", image, caption: messageText, fileName });
        } catch (imageError) {
          logError("Invite Image", imageError);
        }
      }
      if (!result?.success && !template) {
        result = await sendWhatsApp({ recipient: guest.phone || "", message: messageText });
      }
      if (!result?.success) {
        await prisma.sentMessage.create({
          data: {
            guestId: guest.id,
            invitationId: guest.invitationId,
            channel,
            recipient: guest.phone || "n/a",
            message: loggedText,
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
          notOnWhatsApp: result?.notOnWhatsApp,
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
        message: channel === "WHATSAPP" ? loggedText : messageText,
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
