import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { isPlanEventType, parsePlanInput, toPlanInfo } from "@/lib/plans";
import { logError } from "@/lib/logger";

type Params = { params: Promise<{ id: string }> };

/**
 * Changes a plan from /admin. Its new limits apply to its customers at once,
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
    const plan = await prisma.plan.update({ where: { id }, data: parsed.data, include: { _count: { select: { users: true } } } });
    const { _count, ...row } = plan;
    return NextResponse.json({ plan: { ...toPlanInfo(row), customers: _count.users } });
  } catch (error) {
    logError("Update plan", error);
    return NextResponse.json({ error: "Erro ao guardar o plano." }, { status: 500 });
  }
}

/** Deletes a plan nobody has; one with customers is refused (move them first, or hide it from the landing page). */
export async function DELETE(req: Request, { params }: Params) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  const { id } = await params;
  try {
    const existing = await prisma.plan.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
    if (!existing) return NextResponse.json({ error: "Plano não encontrado." }, { status: 404 });
    if (existing._count.users > 0) {
      const who = existing._count.users === 1 ? "1 cliente tem" : `${existing._count.users} clientes têm`;
      return NextResponse.json({ error: `${who} este plano. Mude-os de plano primeiro, ou esconda-o da página inicial.` }, { status: 409 });
    }
    await prisma.plan.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    logError("Delete plan", error);
    return NextResponse.json({ error: "Erro ao apagar o plano." }, { status: 500 });
  }
}
