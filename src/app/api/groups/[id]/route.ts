import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { sanitizeObject } from "@/lib/sanitize";
import { validateGroupName, sameGroupName } from "@/lib/guests/groups";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const data = sanitizeObject(await req.json());
    const { entity: group, response } = await requireOwnedEntity(
      () => prisma.guestGroup.findUnique({ where: { id }, include: { invitation: true } }),
      (g) => g.invitation.userId
    );
    if (response) return response;

    const validated = validateGroupName(data.name);
    if ("error" in validated) return NextResponse.json({ error: validated.error }, { status: 400 });

    const siblings = await prisma.guestGroup.findMany({
      where: { invitationId: group.invitationId, NOT: { id } },
      select: { name: true },
    });
    if (siblings.some((g) => sameGroupName(g.name, validated.name))) {
      return NextResponse.json({ error: "Já existe um grupo com este nome." }, { status: 400 });
    }

    const updated = await prisma.guestGroup.update({ where: { id }, data: { name: validated.name } });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

/** Deletes the group only — its guests stay, just ungrouped (onDelete: SetNull). */
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const { response } = await requireOwnedEntity(
      () => prisma.guestGroup.findUnique({ where: { id }, include: { invitation: true } }),
      (g) => g.invitation.userId
    );
    if (response) return response;

    await prisma.guestGroup.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
