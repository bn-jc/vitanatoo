import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sanitizeObject } from "@/lib/sanitize";
import { isInvitationActive } from "@/lib/grace-period";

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
  } catch (error) {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  // Public route for guests to leave messages
  try {
    const rawData = await req.json();
    const data = sanitizeObject(rawData);
    const { invitationId, author, content, guestId } = data;
    
    if (!invitationId) {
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
      select: { id: true, requireMessageModeration: true, status: true, isPaid: true, userId: true, createdAt: true }
    });

    if (!invitation || invitation.status !== "PUBLISHED") {
      return NextResponse.json({ error: "Convite não encontrado ou indisponível." }, { status: 404 });
    }

    const session = await getSession();
    const isOwner = session && invitation.userId === session.user.id;

    const isActive = await isInvitationActive(invitation as any);
    if (!isActive && !isOwner) {
      let isTestGuest = false;
      if (guestId) {
        const oldestGuest = await prisma.guest.findFirst({
          where: { invitationId: invitation.id },
          orderBy: { createdAt: "asc" }
        });
        isTestGuest = oldestGuest?.id === guestId;
      }

      if (!isTestGuest) {
        return NextResponse.json({ error: "Este convite ainda não foi ativado." }, { status: 403 });
      }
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
  } catch (error) {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
