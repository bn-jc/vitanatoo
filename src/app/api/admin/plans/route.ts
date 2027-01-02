import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { parsePlanInput, toPlanInfo } from "@/lib/plans";
import { logError } from "@/lib/logger";
import { offerPrice, offerState, offerToday } from "@/lib/plan-offer";
import { getPlanOffer } from "@/lib/plan-offer-server";

/** The price plans, in their order, with how many invitations (and accounts, from before events had their own) have each, and the offer on them: /admin's "Planos". Prices are the plans' own; `offerPrice` is what one costs while the offer runs. */
export async function GET(req: Request) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  try {
    const [plans, offer] = await Promise.all([prisma.plan.findMany({
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      include: { _count: { select: { users: true, invitations: true } } },
    }), getPlanOffer()]);
    const running = offer && offerState(offer, offerToday()) === "running" ? offer : null;
    return NextResponse.json({ offer, plans: plans.map(({ _count, ...row }) => {
      const plan = toPlanInfo(row);
      return { ...plan, offerPrice: running && offerPrice(plan, running), customers: _count.users, invitations: _count.invitations };
    }) });
  } catch (error) {
    logError("List plans", error);
    return NextResponse.json({ error: "Erro ao carregar os planos." }, { status: 500 });
  }
}

/** A new plan, from /admin. */
export async function POST(req: Request) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  const parsed = parsePlanInput(body as Record<string, unknown>);
  if (parsed.error !== undefined) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    const plan = await prisma.plan.create({ data: parsed.data });
    return NextResponse.json({ plan: { ...toPlanInfo(plan), customers: 0, invitations: 0 } }, { status: 201 });
  } catch (error) {
    logError("Create plan", error);
    return NextResponse.json({ error: "Erro ao criar o plano." }, { status: 500 });
  }
}
