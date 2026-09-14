"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { getCurrentUser } from "@/lib/users";
import InvitationWizard from "@/components/onboarding/InvitationWizard";

/**
 * Adds another invitation for the already-onboarded owner (e.g. a second
 * day of the wedding, with its own guests/program/template) — reachable
 * any time, unlike `/onboarding`, which is a one-time install-only wizard
 * gated on having zero invitations. The only requirement here is being
 * logged in.
 */
export default function NewInvitationPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <NewInvitationGate />
    </Suspense>
  );
}

function LoadingScreen() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
    </div>
  );
}

function NewInvitationGate() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function check() {
      const user = await getCurrentUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setReady(true);
    }
    check();
  }, [router]);

  if (!ready) return <LoadingScreen />;
  return <InvitationWizard />;
}
