import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession, checkOwnership } from "@/lib/apiAuth";
import { sanitizeObject } from "@/lib/sanitize";
import { validateGroupName, sameGroupName } from "@/lib/guests/groups";

// Unlike /api/tables (whose GET is public so the invite can reveal a guest's
// table), groups are owner-only: how the couple labels their guests is never
// shown to guests.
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

    const groups = await prisma.guestGroup.findMany({
      where: { invitationId },
      orderBy: [{ createdAt: "asc" }, { name: "asc" }],
    });
    return NextResponse.json(groups);
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const { session, response: sessionError } = await requireSession();
  if (sessionError) return sessionError;

  try {
    const data = sanitizeObject(await req.json());
    if (!data.invitationId) {
      return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });
    }
    const invitation = await prisma.invitation.findUnique({ where: { id: data.invitationId } });
    const ownershipError = checkOwnership(invitation?.userId, session);
    if (ownershipError) return ownershipError;

    const validated = validateGroupName(data.name);
    if ("error" in validated) return NextResponse.json({ error: validated.error }, { status: 400 });

    const existing = await prisma.guestGroup.findMany({ where: { invitationId: data.invitationId }, select: { name: true } });
    if (existing.some((g) => sameGroupName(g.name, validated.name))) {
      return NextResponse.json({ error: "Já existe um grupo com este nome." }, { status: 400 });
    }

    const group = await prisma.guestGroup.create({
      data: { invitationId: data.invitationId, name: validated.name },
    });
    return NextResponse.json(group);
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
