import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { checkWhatsAppStatus } from "@/lib/integrations";
import { drainRsvpReplyQueue } from "@/lib/rsvp-reply-queue";

type Params = { params: Promise<{ id: string }> };

const ownInvitation = (id: string) =>
  requireOwnedEntity(
    () => prisma.invitation.findUnique({ where: { id }, select: { userId: true } }),
    (inv) => inv.userId
  );

/** The replies to this invitation's guests' RSVPs waiting for WhatsApp to be back, oldest first. */
export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  try {
    const { response } = await ownInvitation(id);
    if (response) return response;

    const replies = await prisma.queuedRsvpReply.findMany({
      where: { invitationId: id },
      orderBy: { createdAt: "asc" },
      select: { id: true, guestId: true, status: true, createdAt: true, guest: { select: { name: true } } },
    });
    return NextResponse.json(replies.map(({ guest, ...r }) => ({ ...r, guestName: guest.name })));
  } catch {
    return NextResponse.json({ error: "Erro ao carregar as respostas em espera." }, { status: 500 });
  }
}

/**
 * The owner's "Enviar agora": starts sending the waiting replies (all of
 * them: there's one owner) without waiting for the cron. Refused while
 * WhatsApp is still down. The sending, with its pauses, runs after the
 * response.
 */
export async function POST(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  try {
    const { response } = await ownInvitation(id);
    if (response) return response;

    if ((await checkWhatsAppStatus()).state !== "connected") {
      return NextResponse.json({ error: "O WhatsApp ainda não está ligado." }, { status: 409 });
    }
    after(() => drainRsvpReplyQueue());
    return NextResponse.json({ started: true });
  } catch {
    return NextResponse.json({ error: "Erro ao enviar as respostas em espera." }, { status: 500 });
  }
}
