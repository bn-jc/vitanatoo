import { prisma } from "@/lib/db";
import { toPlanInfo, type PlanInfo } from "@/lib/plans";
import { logError } from "@/lib/logger";

/**
 * The plans the landing page shows on the shared app (`isPublic`, in
 * /admin's order). Only ever imported dynamically from src/app/page.tsx on
 * the shared app: the brand-only site has no database. Empty on any error,
 * so the landing page still renders without its prices.
 */
export async function getPublicPlans(): Promise<PlanInfo[]> {
  try {
    const plans = await prisma.plan.findMany({
      where: { isPublic: true },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    });
    return plans.map(toPlanInfo);
  } catch (error) {
    logError("Public plans", error);
    return [];
  }
}
