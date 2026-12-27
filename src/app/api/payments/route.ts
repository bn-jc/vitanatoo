import { NextResponse } from "next/server";
import { requireSession } from "@/lib/apiAuth";
import { prisma } from "@/lib/db";
import { logError } from "@/lib/logger";
import type { PlanPage } from "@/lib/plan-payment-info";
import { builtInvitations, isHeld, lacksPaymentDetails, toPlanPaymentInfo } from "@/lib/plan-payments";
import { isPayableOnline, planMisfit, toPlanInfo } from "@/lib/plans";
import { onlinePaymentsOn } from "@/lib/zenofy";

/** What /dashboard/plano shows the logged-in account: its plan, the ones on offer and what it has paid. */
export async function GET() {
  if (!onlinePaymentsOn()) return NextResponse.json({ error: "Não encontrado." }, { status: 404 });
  const { session, response } = await requireSession();
  if (response) return response;
  const userId = session.user.id;
  try {
    const [user, plans, payments, built] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true, plan: true } }),
      prisma.plan.findMany({ where: { isPublic: true }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] }),
      prisma.planPayment.findMany({ where: { userId, status: { not: "PENDING" } }, orderBy: { createdAt: "desc" } }),
      builtInvitations(userId),
    ]);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({
      plan: user.plan ? toPlanInfo(user.plan) : null,
      offers: plans.map(toPlanInfo).map((p) => ({ ...p, payable: isPayableOnline(p), problem: planMisfit(p, built) })),
      payments: payments.map(toPlanPaymentInfo),
      needsDetails: lacksPaymentDetails(user),
      held: !user.plan && payments.some(isHeld),
    } satisfies PlanPage);
  } catch (error) {
    logError("Plan page", error);
    return NextResponse.json({ error: "Erro ao carregar os planos." }, { status: 500 });
  }
}
