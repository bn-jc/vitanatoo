import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { sanitizeObject } from "@/lib/sanitize";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

/** Guestbook messages allowed per IP per 10 minutes. The form is open to
 * anyone, and messages go live straight away unless the couple moderates
 * them, so without a cap a script could flood an invitation. Generous enough
 * for guests sharing one connection (a family's wifi, a mobile carrier's
 * shared address) who each leave a message or two. */
const GUESTBOOK_POSTS_PER_10_MINUTES = 10;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const invitationId = searchParams.get("invitationId");
  
  if (!invitationId) return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });

  try {
    const invitation = await prisma.invitation.findUnique({ where: { id: invitationId } });
    if (!invitation) {
      return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
    }

    const session = await getSession();
    const isOwner = session && invitation.userId === session.user.id;

    // Guests can only see approved messages of a PUBLISHED invitation
    if (!isOwner) {
      if (invitation.status !== "PUBLISHED" && invitationId !== "demo-vitana-premium") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const messages = await prisma.message.findMany({
        where: { invitationId, approved: true },
        orderBy: { createdAt: 'desc' }
      });
      return NextResponse.json(messages);
    }

    // Owner can see all messages (both approved and pending moderation)
    const messages = await prisma.message.findMany({
      where: { invitationId },
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json(messages);
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  // Public route for guests to leave messages
  if (!checkRateLimit(getClientIp(req), "guestbook", GUESTBOOK_POSTS_PER_10_MINUTES, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Demasiadas mensagens seguidas. Aguarde alguns minutos antes de enviar outra." },
      { status: 429 }
    );
  }

  try {
    const rawData = await req.json();
    const data = sanitizeObject(rawData);
    const { invitationId, author, content } = data;
    
    // A plain id only: an object here ({ "not": "" }) would reach Prisma as
    // a filter instead of a value.
    if (!invitationId || typeof invitationId !== "string") {
      return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });
    }

    if (!author || typeof author !== "string" || author.trim().length < 2 || author.trim().length > 100) {
      return NextResponse.json({ error: "O nome deve ter entre 2 e 100 caracteres." }, { status: 400 });
    }

    if (!content || typeof content !== "string" || content.trim().length < 2 || content.trim().length > 1000) {
      return NextResponse.json({ error: "A mensagem deve ter entre 2 e 1000 caracteres." }, { status: 400 });
    }

    const invitation = await prisma.invitation.findUnique({
      where: { id: invitationId },
      select: { id: true, requireMessageModeration: true, status: true, userId: true, createdAt: true }
    });

    if (!invitation || invitation.status !== "PUBLISHED") {
      return NextResponse.json({ error: "Convite não encontrado ou indisponível." }, { status: 404 });
    }

    const approved = !invitation.requireMessageModeration;

    const msg = await prisma.message.create({
      data: {
        invitationId,
        author,
        content,
        approved
      }
    });
    return NextResponse.json(msg);
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
