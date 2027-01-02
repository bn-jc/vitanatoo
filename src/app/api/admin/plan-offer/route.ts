import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { logError } from "@/lib/logger";
import { offerProblem, offerToday, parseOffer } from "@/lib/plan-offer";
import { removePlanOffer, savePlanOffer } from "@/lib/plan-offer-server";

/** Sets the offer on the plans' prices, in place of the one there was: "Oferta" in /admin/planos (GET /api/admin/plans sends it). */
export async function PUT(req: Request) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  const parsed = parseOffer(await req.json().catch(() => null));
  if (parsed.error !== undefined) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    const plans = await prisma.plan.findMany({ where: { id: { in: Object.keys(parsed.offer.prices) } } });
    const problem = offerProblem(parsed.offer, plans, offerToday());
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    await savePlanOffer(parsed.offer);
    return NextResponse.json({ offer: parsed.offer });
  } catch (error) {
    logError("Save plan offer", error);
    return NextResponse.json({ error: "Erro ao guardar a oferta." }, { status: 500 });
  }
}

/** Ends the offer now (or drops one that hasn't started): the plans go back to their own prices. */
export async function DELETE(req: Request) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  try {
    await removePlanOffer();
    return NextResponse.json({ deleted: true });
  } catch (error) {
    logError("Remove plan offer", error);
    return NextResponse.json({ error: "Erro ao retirar a oferta." }, { status: 500 });
  }
}
