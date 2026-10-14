import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession, checkOwnership } from "@/lib/apiAuth";
import { sanitizeObject } from "@/lib/sanitize";
import { validateMozambicanPhone } from "@/lib/phone";
import { generateUniqueGuestSlug } from "@/lib/guests/generateGuestSlug";
import { normalizeSendStatus } from "@/lib/sent-message-status";
import { serializeCompanionNames } from "@/lib/companion-names";
import { normalizeAttendingCount } from "@/lib/guests/attending";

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

    // A custom link the owner typed gets the same random code as one made
    // from the name ("mauro-cumbe-yeuejhjs"), so it can't be guessed either.
    const customSlug = typeof data.slug === "string" ? data.slug.trim() : "";
    data.slug = await generateUniqueGuestSlug(data.invitationId, customSlug || String(data.name ?? ""));

    if (data.childrenCount !== undefined) {
      const childrenCountNum = Number(data.childrenCount);
      const countLimit = data.count !== undefined ? Number(data.count) : 1;
      if (!Number.isInteger(childrenCountNum) || childrenCountNum < 0 || childrenCountNum > countLimit) {
        return NextResponse.json({ error: "Número de crianças inválido (não pode exceder o nº de pessoas)." }, { status: 400 });
      }
      data.childrenCount = childrenCountNum;
    }

    if (data.companionNames !== undefined) {
      const companionNames = serializeCompanionNames(data.companionNames, data.count !== undefined ? Number(data.count) : 1);
      if (companionNames === undefined) {
        return NextResponse.json({ error: "Nomes dos acompanhantes inválidos (no máximo um por cada pessoa além do convidado)." }, { status: 400 });
      }
      data.companionNames = companionNames;
    }

    if (data.attendingCount !== undefined) {
      const attendingCount = normalizeAttendingCount(data.attendingCount, data.count !== undefined ? Number(data.count) : 1);
      if (attendingCount === undefined) {
        return NextResponse.json({ error: "Número de pessoas que vêm inválido." }, { status: 400 });
      }
      data.attendingCount = attendingCount;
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
