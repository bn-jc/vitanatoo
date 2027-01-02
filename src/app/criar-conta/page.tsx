import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getInstanceMode } from "@/lib/instance-mode";
import { getSiteUrl } from "@/lib/site-url";
import { getSession } from "@/lib/session";
import { safeNextPath } from "@/lib/safe-next-path";
import { getPublicPlans } from "@/lib/public-plans";
import { offerDay } from "@/lib/plan-offer";
import { formatPlanPrice } from "@/lib/plans";
import SignupCard from "./SignupCard";

export const metadata: Metadata = { title: "Criar conta" };

/** Signing up: only on the shared app (INSTANCE_MODE=platform). `?next=` is
 * where to go on to (e.g. the demo they chose), straight away when already logged in; `?plano=`, the plan chosen on the landing page. */
export default async function CriarContaPage({ searchParams }: { searchParams: Promise<{ next?: string | string[]; plano?: string | string[] }> }) {
  if (getInstanceMode() !== "platform") notFound();
  const { next: raw, plano } = await searchParams;
  const next = typeof raw === "string" ? safeNextPath(raw, "") || null : null;
  if (await getSession()) redirect(next ?? "/dashboard");
  const plans = await getPublicPlans();
  const chosen = plans.find((p) => p.name === plano);
  return <SignupCard free={plans.length > 0} plan={chosen ? { name: chosen.name, price: `${formatPlanPrice(chosen)} MZN${chosen.offer ? ` se pagar até ${offerDay(chosen.offer.until)}` : ""}` } : null} next={next} siteHost={getSiteUrl().replace(/^https?:\/\//, "").replace(/\/+$/, "")} />;
}
