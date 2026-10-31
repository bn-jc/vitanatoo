import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { sendWhatsAppTemplate } from "@/lib/whatsapp";
import { toClientInvitation } from "@/lib/db-utils";
import { GUEST_FOR_INVITE_IMAGE, seatedAtTableWhere } from "@/lib/invite-image";
import { seatsTaken } from "@/lib/guests/attending";
import { getSiteUrl } from "@/lib/site-url";
import { logError } from "@/lib/logger";
import { guestMessageTemplate } from "@/lib/whatsapp-guest-template";
import { renderInviteHeader } from "@/lib/whatsapp-header-image";

/**
 * Messages a guest from the dashboard: "WHATSAPP" sends the approved
 * template that fits the guest's state (src/lib/whatsapp-guest-template.ts),
 * or, with `resendInvite`, the invitation again to a guest who hasn't
 * answered (the guest drawer's "Reenviar convite"); "MANUAL" only records that the owner sent `message` by hand. Either way
 * it's logged as a SentMessage.
 */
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

    const body = await req.json().catch(() => ({}));
    const channel = body.channel === "MANUAL" ? "MANUAL" : "WHATSAPP";
    let message: string = body.message || "";
    let messageId: string | undefined;

    if (channel === "WHATSAPP") {
      const resendInvite = body.resendInvite === true;
      if (resendInvite && guest.status !== "PENDING") {
        return NextResponse.json({ error: "O convite só se reenvia a quem ainda não respondeu." }, { status: 400 });
      }
      const template = await guestMessageTemplate(guest, `${getSiteUrl()}/${guest.invitation.slug}/${guest.slug}`, undefined, { resendInvite });
      if (!template) {
        return NextResponse.json({ error: "Não há um modelo aprovado do WhatsApp para convidados que recusaram o convite." }, { status: 400 });
      }
      message = template.preview;

      // The invitation can't go without its image: a failure drawing it fails the send.
      let headerImage: { data: Buffer; fileName: string } | null = null;
      let drawn = true;
      if (template.imageHeader) {
        try {
          const seated = guest.table
            ? seatsTaken(await prisma.guest.findMany({ where: seatedAtTableWhere(guest.table.id), select: { status: true, count: true, attendingCount: true } }))
            : 0;
          const data = await renderInviteHeader(
            toClientInvitation(guest.invitation),
            guest,
            { siteUrl: getSiteUrl(), table: guest.table ? { ...guest.table, seated } : null },
          );
          headerImage = { data, fileName: `convite-${guest.slug || "convidado"}.png` };
        } catch (imageError) {
          logError("Invite Image", imageError);
          drawn = false;
        }
      }
      const result = drawn ? await sendWhatsAppTemplate({ recipient: guest.phone || "", template, headerImage }) : { success: false };

      if (!result.success) {
        await prisma.sentMessage.create({
          data: {
            guestId: guest.id,
            invitationId: guest.invitationId,
            channel,
            recipient: guest.phone || "n/a",
            message,
            status: "FAILED",
          }
        });
        return NextResponse.json({ error: "Falha ao enviar mensagem via WhatsApp." }, { status: 502 });
      }
      messageId = result.messageId;
    }

    await prisma.sentMessage.create({
      data: {
        guestId: guest.id,
        invitationId: guest.invitationId,
        channel,
        recipient: guest.phone || "n/a",
        message,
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
