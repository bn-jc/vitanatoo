import { prisma } from "@/lib/db";
import { parseOffer, type PlanOffer } from "@/lib/plan-offer";

const KEY = "plans.offer";

/** The offer set in /admin/planos, whether it's coming, running or over; null without one. */
export async function getPlanOffer(): Promise<PlanOffer | null> {
  const row = await prisma.platformConfig.findUnique({ where: { key: KEY } });
  if (!row) return null;
  let stored: unknown = null;
  try { stored = JSON.parse(row.value); } catch { /* unreadable: none */ }
  return parseOffer(stored).offer ?? null;
}

export async function savePlanOffer(offer: PlanOffer): Promise<void> {
  const value = JSON.stringify(offer);
  await prisma.platformConfig.upsert({ where: { key: KEY }, create: { key: KEY, value }, update: { value } });
}

export async function removePlanOffer(): Promise<void> {
  await prisma.platformConfig.deleteMany({ where: { key: KEY } });
}
