import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { replyToRsvp, rsvpAnswerOf } from "@/lib/rsvp-reply-queue";
import { whatsAppSendRefusal } from "@/lib/plan-limits";
import { canSendWhatsAppTemplates, WHATSAPP_NOT_FOR_TYPE } from "@/lib/invitation-types";

/**
 * The owner's "Reenviar confirmação" in the guest drawer: WhatsApps the guest
 * the reply to their answer again (the confirmation with its card, or the
 * reply to a decline), whenever they answered, whatever the automatic reply
 * setting. Like the automatic one, it waits in the queue if WhatsApp is
 * down (src/lib/rsvp-reply-queue.ts). Answers once it's sent or queued.
 */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const { entity: guest, response } = await requireOwnedEntity(
      () => prisma.guest.findUnique({ where: { id }, include: { invitation: true } }),
      (g) => g.invitation.userId
    );
    if (response) return response;

    const answer = rsvpAnswerOf(guest.status);
    if (!answer) {
      return NextResponse.json({ error: "Este convidado ainda não respondeu ao convite." }, { status: 400 });
    }
    if (!guest.phone) {
      return NextResponse.json({ error: "Este convidado não tem número de telefone." }, { status: 400 });
    }
    if (!canSendWhatsAppTemplates(guest.invitation)) {
      return NextResponse.json({ error: WHATSAPP_NOT_FOR_TYPE }, { status: 400 });
    }
    const noPlan = await whatsAppSendRefusal(guest.invitation.userId);
    if (noPlan) return NextResponse.json(noPlan, { status: 403 });

    const outcome = await replyToRsvp({ ...guest, phone: guest.phone }, answer);
    return NextResponse.json({ outcome });
  } catch {
    return NextResponse.json({ error: "Erro ao reenviar a confirmação." }, { status: 500 });
  }
}
