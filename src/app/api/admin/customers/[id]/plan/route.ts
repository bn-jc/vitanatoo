import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { logError, logInfo } from "@/lib/logger";

/**
 * Gives a customer the plan they paid for (`{ planId }`), or takes it away
 * (`{ planId: null }`), from /admin. Taking it away unpublishes nothing; it
 * stops publishing and WhatsApp messages from then on (src/lib/plan-limits.ts).
 */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const planId: unknown = body?.planId;
  if (planId !== null && (typeof planId !== "string" || !planId)) {
    return NextResponse.json({ error: "Plano inválido." }, { status: 400 });
  }
  try {
    const customer = await prisma.user.findUnique({ where: { id }, select: { id: true, phone: true } });
    if (!customer) return NextResponse.json({ error: "Cliente não encontrado." }, { status: 404 });
    if (planId !== null) {
      const plan = await prisma.plan.findUnique({ where: { id: planId }, select: { id: true } });
      if (!plan) return NextResponse.json({ error: "Plano não encontrado." }, { status: 404 });
    }
    const updated = await prisma.user.update({
      where: { id },
      data: { planId, planGrantedAt: planId ? new Date() : null },
      select: { planId: true, planGrantedAt: true },
    });
    logInfo("Admin", `Cliente ${customer.id} (${customer.phone}): plano ${planId ?? "retirado"}.`);
    return NextResponse.json(updated);
  } catch (error) {
    logError("Set customer plan", error);
    return NextResponse.json({ error: "Erro ao mudar o plano." }, { status: 500 });
  }
}
