import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import InvitationWizard from "@/components/onboarding/InvitationWizard";
import DashboardMarker from "@/components/dashboard/DashboardMarker";
import { getInstanceMode } from "@/lib/instance-mode";
import { getSession } from "@/lib/session";
import { getPublicPlans } from "@/lib/public-plans";

export const metadata: Metadata = {
  title: "Criar o convite",
  description: "Escrevam os nomes e a data, escolham o modelo e vejam o vosso convite. Só depois criam a conta, para o guardar.",
};

/**
 * Creating an invitation before having an account: only on the shared app
 * (INSTANCE_MODE=platform), where every "Criar o meu convite" leads. Nothing
 * is saved here: the last step is the account (/criar-conta), which keeps it.
 * Someone logged in creates it in their own dashboard instead. `?template=`,
 * `?tipo=` and `?plano=` (the plan chosen on the landing page) are carried on,
 * the plan shown only if it's one we sell.
 */
export default async function CriarConvitePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (getInstanceMode() !== "platform") notFound();
  const params = await searchParams;
  if (await getSession()) {
    const query = new URLSearchParams();
    for (const key of ["template", "tipo"]) if (typeof params[key] === "string") query.set(key, params[key]);
    redirect(query.size > 0 ? `/dashboard/new?${query}` : "/dashboard");
  }
  const plan = typeof params.plano === "string" ? (await getPublicPlans()).find((p) => p.name === params.plano)?.name ?? null : null;
  return (
    <>
      <DashboardMarker />
      <Suspense>
        <InvitationWizard visitor plan={plan} />
      </Suspense>
    </>
  );
}
