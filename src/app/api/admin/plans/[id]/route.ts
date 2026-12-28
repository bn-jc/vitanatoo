import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { isPlanEventType, parsePlanInput, toPlanInfo } from "@/lib/plans";
import { logError } from "@/lib/logger";

type Params = { params: Promise<{ id: string }> };

/**
 * Changes a plan from /admin. Its new limits apply to its events at once,
 * but only to what they do next: nothing already published or added is undone.
 */
export async function PUT(req: Request, { params }: Params) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  try {
    const existing = await prisma.plan.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Plano não encontrado." }, { status: 404 });
    const parsed = parsePlanInput(body as Record<string, unknown>, {
      ...existing,
      eventType: isPlanEventType(existing.eventType) ? existing.eventType : null,
    });
    if (parsed.error !== undefined) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const plan = await prisma.plan.update({ where: { id }, data: parsed.data, include: { _count: { select: { users: true, invitations: true } } } });
    const { _count, ...row } = plan;
    return NextResponse.json({ plan: { ...toPlanInfo(row), customers: _count.users, invitations: _count.invitations } });
  } catch (error) {
    logError("Update plan", error);
    return NextResponse.json({ error: "Erro ao guardar o plano." }, { status: 500 });
  }
}

/** Deletes a plan nobody has; one in use is refused (change those first, or hide it from the landing page). */
export async function DELETE(req: Request, { params }: Params) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  const { id } = await params;
  try {
    const existing = await prisma.plan.findUnique({ where: { id }, include: { _count: { select: { users: true, invitations: true } } } });
    if (!existing) return NextResponse.json({ error: "Plano não encontrado." }, { status: 404 });
    const { users, invitations } = existing._count;
    if (users + invitations > 0) {
      const who = invitations === 1 ? "1 convite tem" : invitations > 1 ? `${invitations} convites têm` : users === 1 ? "1 conta tem" : `${users} contas têm`;
      return NextResponse.json({ error: `${who} este plano. Mude-os de plano primeiro, ou esconda-o da página inicial.` }, { status: 409 });
    }
    await prisma.plan.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    logError("Delete plan", error);
    return NextResponse.json({ error: "Erro ao apagar o plano." }, { status: 500 });
  }
}
