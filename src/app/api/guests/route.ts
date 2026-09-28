import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession, checkOwnership } from "@/lib/apiAuth";
import { sanitizeObject } from "@/lib/sanitize";
import { validateMozambicanPhone } from "@/lib/phone";
import { generateUniqueGuestSlug } from "@/lib/guests/generateGuestSlug";
import { slugifyName, GUEST_RESERVED_SLUGS } from "@/lib/slug";
import { normalizeSendStatus } from "@/lib/sent-message-status";

export async function GET(req: Request) {
  const { session, response: sessionError } = await requireSession();
  if (sessionError) return sessionError;

  const { searchParams } = new URL(req.url);
  const invitationId = searchParams.get("invitationId");

  if (!invitationId) return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });

  try {
    const invitation = await prisma.invitation.findUnique({ where: { id: invitationId } });
    const ownershipError = checkOwnership(invitation?.userId, session);
    if (ownershipError) return ownershipError;

    const guests = await prisma.guest.findMany({
      where: { invitationId },
      orderBy: { name: 'asc' },
      include: { sentMessages: { orderBy: { createdAt: 'desc' }, take: 1 } },
    });

    // Contact status is derived from the SentMessage log (the source of
    // truth for whether/how a guest was actually contacted), not tracked
    // as separate client-only state.
    const withContactStatus = guests.map(({ sentMessages, ...guest }) => {
      const last = sentMessages[0];
      return {
        ...guest,
        lastMessageStatus: last ? normalizeSendStatus(last.status) : null,
        lastMessageChannel: last?.channel ?? null,
        lastMessageAt: last?.createdAt ?? null,
      };
    });

    return NextResponse.json(withContactStatus);
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const { session, response: sessionError } = await requireSession();
  if (sessionError) return sessionError;

  try {
    const rawData = await req.json();
    const data = sanitizeObject(rawData);

    // Validate ownership of the invitation
    if (!data.invitationId) {
      return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });
    }
    const invitation = await prisma.invitation.findUnique({
      where: { id: data.invitationId }
    });
    const ownershipError = checkOwnership(invitation?.userId, session);
    if (ownershipError) return ownershipError;

    // Phone validation and normalization
    if (data.phone !== undefined && data.phone !== null && data.phone !== "") {
      const phoneValidation = validateMozambicanPhone(String(data.phone));
      if (!phoneValidation.valid) {
        return NextResponse.json({ error: phoneValidation.error }, { status: 400 });
      }
      data.phone = phoneValidation.cleanPhone;
    } else {
      data.phone = null;
    }

    if (typeof data.name === "string" && data.name.trim()) {
      const customSlug = typeof data.slug === "string" ? data.slug.trim() : "";
      if (customSlug) {
        const candidate = slugifyName(customSlug);
        if (GUEST_RESERVED_SLUGS.has(candidate)) {
          return NextResponse.json({ error: "Este link está reservado. Escolha outro." }, { status: 400 });
        }
        const existing = await prisma.guest.findUnique({
          where: { invitationId_slug: { invitationId: data.invitationId, slug: candidate } },
          select: { id: true },
        });
        if (existing) {
          return NextResponse.json({ error: "Este link já está em uso por outro convidado." }, { status: 400 });
        }
        data.slug = candidate;
      } else {
        data.slug = await generateUniqueGuestSlug(data.invitationId, data.name);
      }
    }

    if (data.childrenCount !== undefined) {
      const childrenCountNum = Number(data.childrenCount);
      const countLimit = data.count !== undefined ? Number(data.count) : 1;
      if (!Number.isInteger(childrenCountNum) || childrenCountNum < 0 || childrenCountNum > countLimit) {
        return NextResponse.json({ error: "Número de crianças inválido (não pode exceder o nº de pessoas)." }, { status: 400 });
      }
      data.childrenCount = childrenCountNum;
    }

    if (data.groupId) {
      const group = await prisma.guestGroup.findUnique({ where: { id: String(data.groupId) } });
      if (!group || group.invitationId !== data.invitationId) {
        return NextResponse.json({ error: "Grupo inválido." }, { status: 400 });
      }
    } else {
      data.groupId = null;
    }

    const guest = await prisma.guest.create({ data });
    return NextResponse.json(guest);
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
