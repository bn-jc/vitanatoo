import type { Prisma } from "@prisma/client";
import { EVENT_PLANS, RETIRED_PLANS } from "@/lib/plans";

/**
 * Brings a shared app's plans to today's price list: Pequeno, Essencial and
 * Completo get their new price and people (what /admin wrote on them stays),
 * and the first price list's plans go. One that an event or account still has
 * is kept, hidden: removing it would leave that customer on the free plan.
 * Run once, at boot (src/lib/db.ts).
 */
export async function applyPriceList(tx: Prisma.TransactionClient) {
  for (const plan of EVENT_PLANS) {
    const { name, audience, price, priceMax, priceFrom, guestLimit, isPublic } = plan;
    const { count } = await tx.plan.updateMany({ where: { name }, data: { audience, price, priceMax, priceFrom, guestLimit, isPublic } });
    if (count === 0) await tx.plan.create({ data: plan });
  }
  const retired = { name: { in: RETIRED_PLANS } };
  await tx.plan.deleteMany({ where: { ...retired, users: { none: {} }, invitations: { none: {} } } });
  await tx.plan.updateMany({ where: retired, data: { isPublic: false } });
}
