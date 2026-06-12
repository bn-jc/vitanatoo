import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { notifyGuest } from "@/lib/otp";
import { checkRateLimit } from "@/lib/rate-limit";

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

    // Rate limit by authenticated user ID (max 20 per minute)
    if (!checkRateLimit(session.user.id, "guest_sms", 20, 60 * 1000)) {
      return NextResponse.json(
        { error: "Excedeu o limite de envio de SMS. Aguarde um momento antes de tentar novamente." },
        { status: 429 }
      );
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

    // 4. Trial/Payment Verification
    if (!guest.invitation.isPaid) {
      // Unpaid invitations can only send SMS to the oldest (first created) guest
      const oldestGuest = await prisma.guest.findFirst({
        where: { invitationId: guest.invitationId },
        orderBy: { createdAt: "asc" },
      });

      if (!oldestGuest || guest.id !== oldestGuest.id) {
        return NextResponse.json(
          { error: "Este convite ainda não foi ativado. Apenas pode notificar o primeiro convidado de teste." },
          { status: 403 }
        );
      }
    }

    // 5. Phone presence check
    if (!guest.phone) {
      return NextResponse.json(
        { error: "O convidado não tem um número de telefone associado." },
        { status: 400 }
      );
    }

    // 6. Template parsing
    const body = await req.json().catch(() => ({}));
    const template = body.template === "rsvpReminder" ? "rsvpReminder" : "invite";

    // 7. Invite URL construction
    const origin = req.headers.get("origin") || new URL(req.url).origin;
    const inviteUrl = `${origin}/invite/${guest.invitationId}?g=${guest.id}`;

    // 8. SMS Dispatch
    const smsResult = await notifyGuest({
      phone: guest.phone,
      guestName: guest.name,
      inviteUrl,
      template,
    });

    if (!smsResult.success) {
      return NextResponse.json(
        { error: "Falha ao enviar o SMS de convite. Verifique o número de telefone e tente novamente." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      messageId: smsResult.messageId,
      apiStatus: smsResult.apiStatus,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Erro interno do servidor ao processar a notificação." },
      { status: 500 }
    );
  }
}
