import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { checkWhatsAppStatus } from "@/lib/integrations";
import { drainRsvpReplyQueue, queueRsvpReply, rsvpAnswerOf } from "@/lib/rsvp-reply-queue";
import { whatsAppSendRefusal } from "@/lib/plan-limits";
import { canSendWhatsAppTemplates, WHATSAPP_NOT_FOR_TYPE } from "@/lib/invitation-types";

const MAX_GUESTS = 500;

/**
 * The owner's "Reenviar confirmação" for several guests at once (Messages
 * tab): puts the reply to each one's answer in the queue
 * (src/lib/rsvp-reply-queue.ts), so they go out from the server with the
 * person-like pauses between them, rather than as a burst. Guests who
 * haven't answered or have no phone are left out. Starts sending straight
 * away if WhatsApp is connected; otherwise they wait for it like any reply.
 * Refused when WhatsApp isn't set up at all.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const { entity: invitation, response } = await requireOwnedEntity(
      () => prisma.invitation.findUnique({ where: { id } }),
      (inv) => inv.userId
    );
    if (response) return response;

    const body = await req.json().catch(() => null);
    const guestIds: unknown = body?.guestIds;
    if (!Array.isArray(guestIds) || guestIds.length === 0 || guestIds.length > MAX_GUESTS || !guestIds.every((g) => typeof g === "string")) {
      return NextResponse.json({ error: "Lista de convidados inválida." }, { status: 400 });
    }

    if (!canSendWhatsAppTemplates(invitation)) {
      return NextResponse.json({ error: WHATSAPP_NOT_FOR_TYPE }, { status: 400 });
    }
    const noPlan = await whatsAppSendRefusal(invitation.userId);
    if (noPlan) return NextResponse.json(noPlan, { status: 403 });

    // Nothing would ever send them: the queue only empties into a connected WhatsApp.
    const whatsApp = (await checkWhatsAppStatus()).state;
    if (whatsApp === "not_configured") {
      return NextResponse.json({ error: "O WhatsApp não está configurado." }, { status: 409 });
    }

    const guests = await prisma.guest.findMany({ where: { id: { in: guestIds }, invitationId: id } });
    let queued = 0;
    for (const guest of guests) {
      const answer = rsvpAnswerOf(guest.status);
      if (!answer || !guest.phone) continue;
      const replyGuest = { ...guest, phone: guest.phone, invitation };
      await queueRsvpReply(replyGuest, answer);
      queued++;
    }

    const connected = whatsApp === "connected";
    if (queued > 0 && connected) after(() => drainRsvpReplyQueue());
    return NextResponse.json({ queued, skipped: guestIds.length - queued, sending: queued > 0 && connected });
  } catch {
    return NextResponse.json({ error: "Erro ao reenviar as confirmações." }, { status: 500 });
  }
}
