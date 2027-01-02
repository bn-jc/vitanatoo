"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import SignupForm from "@/components/auth/SignupForm";
import { saveChosenPlan } from "@/lib/chosen-plan";
import { FREE_GUEST_LIMIT } from "@/lib/plans";
import KeptInvitation from "@/components/onboarding/KeptInvitation";
import AccountStep from "@/components/onboarding/AccountStep";
import { readReady, SAVE_READY_PATH } from "@/lib/ready-invitation";
import DashboardMarker from "@/components/dashboard/DashboardMarker";

/** /criar-conta's page: the signup card, then on to `next` (saving the invitation just made, from /criar-convite), or to creating the first invitation. */
export default function SignupCard({ siteHost, next, plan, free }: {
  siteHost: string;
  next: string | null;
  /** The plan chosen on the landing page, its price written out ("750 MZN se pagar até 14 de fevereiro"). */
  plan: { name: string; price: string } | null;
  /** Whether there are plans, so an account starts on the free one. */
  free: boolean;
}) {
  const router = useRouter();
  const planName = plan?.name;
  // Straight here (e.g. from "Entrar") with an invitation still in the browser: the account keeps it all the same.
  const [found, setFound] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows it, after mounting
  useEffect(() => { if (!next) setFound(!!readReady()); }, [next]);
  const goTo = found ? SAVE_READY_PATH : next;
  // Also for whoever opens the link itself, without the landing page's button.
  useEffect(() => { if (planName) saveChosenPlan(planName); }, [planName]);
  const form = (kept: boolean) => (
    <SignupForm siteHost={siteHost} next={goTo} plan={plan} free={free} kept={kept ? <KeptInvitation plan={plan ? `Plano ${plan.name}, ${plan.price}. Paga só depois.` : free ? `Grátis até ${FREE_GUEST_LIMIT} pessoas` : undefined} /> : undefined} onSignedUp={() => router.replace(goTo ?? "/onboarding")} />
  );
  if (goTo === SAVE_READY_PATH) return <AccountStep>{form(true)}</AccountStep>;
  return (
    <div className="auth-page" style={{ position: "relative" }}>
      <DashboardMarker />
      {/* The landing page's look: this is its next step. */}
      <span className="mkt-root" hidden />
      <div style={{ position: "absolute", top: "1.5rem", left: "1.5rem", zIndex: 10 }}>
        <Link href="/" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", textDecoration: "none", fontSize: "0.88rem", fontWeight: 600, color: "hsl(var(--fg2))", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "0.5rem 1rem", borderRadius: "999px" }}>
          <ArrowLeft size={16} /> Voltar ao Início
        </Link>
      </div>
      <div className="auth-card anim-up" style={{ maxWidth: 480 }}>{form(false)}</div>
    </div>
  );
}
