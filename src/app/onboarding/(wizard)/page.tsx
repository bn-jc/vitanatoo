"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { getCurrentUser } from "@/lib/users";
import { getInvitations } from "@/lib/invitations";
import InvitationWizard from "@/components/onboarding/InvitationWizard";
import DashboardMarker from "@/components/dashboard/DashboardMarker";

/**
 * The one-time setup wizard for a freshly installed instance — reachable
 * ONLY while the owner has zero invitations yet. Once the first invitation
 * exists, this always redirects away; adding further invitations later
 * (e.g. a second day of the wedding) happens at `/dashboard/new` instead,
 * not here — `/onboarding` is install-time only, not a general "create"
 * entry point.
 */
export default function OnboardingPage() {
  return (
    <>
      <DashboardMarker />
      <Suspense fallback={<LoadingScreen />}>
        <OnboardingGate />
      </Suspense>
    </>
  );
}

function LoadingScreen() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
    </div>
  );
}

function OnboardingGate() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // A check that outlives its effect (unmounted, or re-run) stops at its
    // next await, so it never redirects or updates a page that's gone.
    let cancelled = false;
    async function check() {
      const user = await getCurrentUser();
      if (cancelled) return;
      if (!user) {
        router.push("/login");
        return;
      }
      const invitations = await getInvitations();
      if (cancelled) return;
      if (invitations.length > 0) {
        router.push("/dashboard");
        return;
      }
      setReady(true);
    }
    check();
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (!ready) return <LoadingScreen />;
  return <InvitationWizard resume />;
}
