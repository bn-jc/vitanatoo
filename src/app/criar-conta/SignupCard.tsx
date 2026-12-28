"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import SignupForm from "@/components/auth/SignupForm";
import { saveChosenPlan } from "@/lib/chosen-plan";
import DashboardMarker from "@/components/dashboard/DashboardMarker";

/** /criar-conta's page: the signup card, then on to `next`, or to creating the first invitation. */
export default function SignupCard({ siteHost, next, plan, free }: {
  siteHost: string;
  next: string | null;
  /** The plan chosen on the landing page. */
  plan: { name: string; price: string } | null;
  /** Whether there are plans, so an account starts on the free one. */
  free: boolean;
}) {
  const router = useRouter();
  const planName = plan?.name;
  // Also for whoever opens the link itself, without the landing page's button.
  useEffect(() => { if (planName) saveChosenPlan(planName); }, [planName]);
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
      <div className="auth-card anim-up" style={{ maxWidth: 480 }}>
        <SignupForm siteHost={siteHost} next={next} plan={plan} free={free} onSignedUp={() => router.replace(next ?? "/onboarding")} />
      </div>
    </div>
  );
}
