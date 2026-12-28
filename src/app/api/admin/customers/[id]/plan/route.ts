import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { logError } from "@/lib/logger";

/**
 * Takes away the plan an account has from before each event had its own
 * (User.planId), from /admin: its new invitations then start without one. The
 * invitations it has keep theirs. Plans are given to invitations now
 * (/api/admin/invitations/[id]/plan).
 */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  const { id } = await params;
  try {
    const { count } = await prisma.user.updateMany({ where: { id }, data: { planId: null, planGrantedAt: null } });
    if (count === 0) return NextResponse.json({ error: "Cliente não encontrado." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    logError("Remove account plan", error);
    return NextResponse.json({ error: "Erro ao retirar o plano." }, { status: 500 });
  }
}
