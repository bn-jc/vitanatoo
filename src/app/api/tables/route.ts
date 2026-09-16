import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession, requireOwnedEntity } from "@/lib/api-auth";
import { sanitizeObject } from "@/lib/sanitize";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const invitationId = searchParams.get("invitationId");
  
  if (!invitationId) return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });

  try {
    const tables = await prisma.table.findMany({
      where: { invitationId },
      orderBy: { name: 'asc' }
    });
    return NextResponse.json(tables);
  } catch (error) {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  try {
    const rawData = await req.json();
    const data = sanitizeObject(rawData);

    // Validate ownership of the invitation
    if (!data.invitationId) {
      return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });
    }
    const owned = await requireOwnedEntity(
      () => prisma.invitation.findUnique({ where: { id: data.invitationId } }),
      (inv) => inv.userId
    );
    if ("error" in owned) return owned.error;

    const table = await prisma.table.create({ data });
    return NextResponse.json(table);
  } catch (error) {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
