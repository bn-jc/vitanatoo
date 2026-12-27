"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import SignupForm from "@/components/auth/SignupForm";
import DashboardMarker from "@/components/dashboard/DashboardMarker";

/** /criar-conta's page: the signup card, then on to `next`, or to creating the first invitation. */
export default function SignupCard({ siteHost, next }: { siteHost: string; next: string | null }) {
  const router = useRouter();
  return (
    <div className="auth-page" style={{ position: "relative" }}>
      <DashboardMarker />
      <div className="mesh-bg" />
      <div style={{ position: "absolute", top: "1.5rem", left: "1.5rem", zIndex: 10 }}>
        <Link href="/" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", textDecoration: "none", fontSize: "0.88rem", fontWeight: 600, color: "hsl(var(--fg2))", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", padding: "0.5rem 1rem", borderRadius: "999px" }}>
          <ArrowLeft size={16} /> Voltar ao Início
        </Link>
      </div>
      <div className="auth-card anim-up glow" style={{ maxWidth: 480 }}>
        <SignupForm siteHost={siteHost} next={next} onSignedUp={() => router.replace(next ?? "/onboarding")} />
      </div>
    </div>
  );
}
