"use client";
import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import SignInForm from "@/components/auth/SignInForm";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import CodeSignInForm from "@/components/auth/CodeSignInForm";
import { useInstance } from "@/lib/InstanceContext";
import { readSignupDraft } from "@/lib/signup-draft";
import { safeNextPath } from "@/lib/safe-next-path";
import AccountStep from "@/components/onboarding/AccountStep";
import { SAVE_READY_PATH } from "@/lib/ready-invitation";
import DashboardMarker from "@/components/dashboard/DashboardMarker";

/** Logging in, or resetting a forgotten password. Switching between the two
 * starts the other one afresh but keeps the phone number typed so far. On
 * the shared app there's no password: a code by WhatsApp instead. */
function LoginCard() {
  const { mode: instanceMode } = useInstance();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));

  const [mode, setMode] = useState<"login" | "reset">("login");
  const [phone, setPhone] = useState("");
  // Sent here from the sign-up form ("Este número já tem conta"): the number they typed there.
  useEffect(() => {
    if (instanceMode !== "platform") return;
    const typed = readSignupDraft()?.details.phone;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows it, after mounting
    if (typed) setPhone((now) => now || typed);
  }, [instanceMode]);
  const onSignedIn = () => router.push(next);

  if (instanceMode === "platform" && next === SAVE_READY_PATH) {
    return <AccountStep><CodeSignInForm next={next} phone={phone} setPhone={setPhone} onSignedIn={onSignedIn} /></AccountStep>;
  }

  const card = (
    <div className={instanceMode === "platform" ? "auth-card anim-up" : "auth-card anim-up glow"} style={{ maxWidth: 480 }}>
      {instanceMode === "platform" ? (
        <CodeSignInForm next={searchParams.get("next") && next} phone={phone} setPhone={setPhone} onSignedIn={onSignedIn} />
      ) : mode === "login" ? (
        <SignInForm phone={phone} setPhone={setPhone} onSignedIn={onSignedIn} onForgotPassword={() => setMode("reset")} />
      ) : (
        <ResetPasswordForm phone={phone} setPhone={setPhone} onSignedIn={onSignedIn} onBack={() => setMode("login")} />
      )}
    </div>
  );
  // The shared app's login follows its landing page's look, like /criar-conta.
  return (
    <div className="auth-page" style={{ position: "relative" }}>
      {/* The owner's side: readable accent, focus rings, one button system. */}
      <DashboardMarker />
      {instanceMode === "platform" ? <span className="mkt-root" hidden /> : <div className="mesh-bg" />}

      <div style={{ position: "absolute", top: "1.5rem", left: "1.5rem", zIndex: 10 }}>
        <Link
          href="/"
          style={{
            display: "inline-flex", alignItems: "center", gap: "0.5rem",
            textDecoration: "none", fontSize: "0.88rem", fontWeight: 600,
            color: "hsl(var(--fg2))", background: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))", padding: "0.5rem 1rem",
            borderRadius: "999px", transition: "all 0.2s",
          }}
        >
          <ArrowLeft size={16} /> Voltar ao Início
        </Link>
      </div>
      {card}
    </div>
  );
}

// ---------------------------------------------------------------------------
export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
          <Loader2 size={36} className="spin" style={{ color: "hsl(var(--p))" }} />
        </div>
      }
    >
      <LoginCard />
    </Suspense>
  );
}
