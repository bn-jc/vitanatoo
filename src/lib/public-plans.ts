import { prisma } from "@/lib/db";
import { toPlanInfo, type PlanInfo } from "@/lib/plans";
import { logError } from "@/lib/logger";
import { offerToday, withOffer } from "@/lib/plan-offer";
import { getPlanOffer } from "@/lib/plan-offer-server";

/**
 * The plans the landing page shows on the shared app (`isPublic`, in
 * /admin's order), at today's prices, a running offer's included. Only ever imported dynamically from src/app/page.tsx on
 * the shared app: the brand-only site has no database. Empty on any error,
 * so the landing page still renders without its prices.
 */
export async function getPublicPlans(): Promise<PlanInfo[]> {
  try {
    const [plans, offer] = await Promise.all([prisma.plan.findMany({
      where: { isPublic: true },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    }), getPlanOffer().catch((error) => { logError("Plan offer", error); return null; })]);
    return withOffer(plans.map(toPlanInfo), offer, offerToday());
  } catch (error) {
    logError("Public plans", error);
    return [];
  }
}
