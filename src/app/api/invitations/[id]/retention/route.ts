import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { invitationDeletesOn } from "@/lib/retention-server";

/**
 * When the owner's invitation will be deleted (src/lib/retention.ts), for the
 * dashboard's notice: `{ deletesOn: ISO date | null }`, null when it won't be
 * (no event date, or not the shared app).
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const { entity, response } = await requireOwnedEntity(
      () => prisma.invitation.findUnique({ where: { id }, select: { userId: true, eventDate: true, planId: true, oldTerms: true } }),
      (inv) => inv.userId
    );
    if (response) return response;
    const deletesOn = await invitationDeletesOn(entity);
    return NextResponse.json({ deletesOn: deletesOn ? deletesOn.toISOString() : null });
  } catch {
    return NextResponse.json({ error: "Erro ao ler a data de conservação." }, { status: 500 });
  }
}
