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
import { canReceiveRegistryMessage, registryTemplate, thankYouTemplate } from "@/lib/whatsapp-templates";
import { canGetThankYou, canSendThankYouNow } from "@/lib/thank-you-notifications";
import { isRegistryRevealed } from "@/lib/registry-reveal";
import { formatDate } from "@/lib/date-utils";
import { renderInviteHeader } from "@/lib/whatsapp-header-image";
import { canSendWhatsAppTemplates, WHATSAPP_NOT_FOR_TYPE } from "@/lib/invitation-types";
import { guestPath } from "@/lib/customer-handle";
import { countedGuestData, whatsAppRefusal } from "@/lib/whatsapp-allowance";

/**
 * Messages a guest from the dashboard: "WHATSAPP" sends the approved
 * template that fits the guest's state (src/lib/whatsapp-guest-template.ts),
 * or, with `resendInvite`, the invitation again to a guest who hasn't
 * answered (the guest drawer's "Reenviar convite"), or, with `kind:
 * "registry"`, the gift-list message (the Messages tab's "Lista de
 * presentes"), or, with `kind: "thank-you"`, the post-wedding thank-you
 * (the Messages tab's "Enviar agora", for guests the automatic one hasn't
 * thanked); "MANUAL" only records that the owner sent `message` by hand. Either way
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
      if (!canSendWhatsAppTemplates(guest.invitation)) {
        return NextResponse.json({ error: WHATSAPP_NOT_FOR_TYPE }, { status: 400 });
      }
      // The shared app: only once we approved this invitation, up to its number of guests.
      const refusal = await whatsAppRefusal(guest.invitation, guest);
      if (refusal) return NextResponse.json({ error: refusal, code: "WHATSAPP_NOT_ALLOWED" }, { status: 403 });
      const resendInvite = body.resendInvite === true;
      if (resendInvite && guest.status !== "PENDING") {
        return NextResponse.json({ error: "O convite só se reenvia a quem ainda não respondeu." }, { status: 400 });
      }
      let template;
      if (body.kind === "registry") {
        if (!guest.invitation.registryStore?.trim()) {
          return NextResponse.json({ error: "Indique primeiro a loja da lista de presentes (Editar › Lista de Presentes)." }, { status: 400 });
        }
        // Never announce a list the guest can't see yet on their invitation.
        if (!guest.invitation.showRegistry) {
          return NextResponse.json({ error: "A lista de presentes está desligada no convite. Ligue-a em Editar › Lista de Presentes." }, { status: 400 });
        }
        const revealDate = guest.invitation.registryRevealDate?.toISOString();
        if (!isRegistryRevealed({ registryRevealDate: revealDate })) {
          return NextResponse.json({ error: `A lista de presentes só aparece no convite a partir de ${formatDate(revealDate)}.` }, { status: 400 });
        }
        const reached = guest.status === "PENDING" && (await prisma.sentMessage.count({ where: { guestId: guest.id, status: "SENT" } })) > 0;
        if (!canReceiveRegistryMessage(guest, reached)) {
          return NextResponse.json({ error: "A lista de presentes só se envia a quem confirmou ou já recebeu o convite." }, { status: 400 });
        }
        template = registryTemplate(guest.invitation, guest);
      } else if (body.kind === "thank-you") {
        // It thanks them for coming: never before the wedding day.
        if (!canSendThankYouNow(guest.invitation.eventDate)) {
          return NextResponse.json({ error: `O agradecimento só se envia a partir do dia ${guest.invitation.type === "birthday" ? "da festa" : "do casamento"}.` }, { status: 400 });
        }
        if (guest.thankYouNotifiedAt) {
          return NextResponse.json({ error: "Este convidado já recebeu o agradecimento." }, { status: 400 });
        }
        if (!canGetThankYou(guest)) {
          return NextResponse.json({ error: "O agradecimento só se envia a quem confirmou presença e tem telemóvel." }, { status: 400 });
        }
        template = thankYouTemplate(guest.invitation, guest);
      } else {
        template = await guestMessageTemplate(guest, `${getSiteUrl()}${guestPath(guest.invitation, guest.slug)}`, undefined, { resendInvite });
      }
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
      const sentAt = new Date();
      const marks: Record<string, Date> = { ...countedGuestData(guest, sentAt) };
      // So the gift-list card in the Messages tab doesn't send it to them again.
      if (body.kind === "registry") marks.registryNotifiedAt = sentAt;
      // So neither the automatic thank-you nor this button thanks them again.
      else if (body.kind === "thank-you") marks.thankYouNotifiedAt = sentAt;
      if (Object.keys(marks).length > 0) await prisma.guest.update({ where: { id: guest.id }, data: marks });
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
