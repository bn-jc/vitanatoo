import { NextResponse } from "next/server";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { prisma } from "@/lib/db";
import { refreshPayment, toPlanPaymentInfo } from "@/lib/plan-payments";
import { onlinePaymentsOn } from "@/lib/zenofy";

/** One of the logged-in account's payments, asking Zenofy while it's pending: the customer is back from paying. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!onlinePaymentsOn()) return NextResponse.json({ error: "Não encontrado." }, { status: 404 });
  const { id } = await params;
  const { entity, response } = await requireOwnedEntity(() => prisma.planPayment.findUnique({ where: { id } }), (p) => p.userId);
  if (response) return response;
  return NextResponse.json({ payment: toPlanPaymentInfo(await refreshPayment(entity)) });
}
