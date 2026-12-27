"use client";
import { Suspense, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { getCurrentUser } from "@/lib/users";
import { cloneDemoInvitation } from "@/lib/invitations";
import { authPath, fromDemoPath } from "@/lib/safe-next-path";
import { useToast } from "@/components/ui/Toast";

/**
 * "Use this template" landing for a public demo (see the CTA on
 * src/app/[eventSlug]/InviteClient.tsx) — not logged in yet gets bounced to
 * `/login?next=<this page>` so the clone resumes right after login; already
 * logged in seeds a new DRAFT invitation from the demo and drops the owner
 * straight into its dashboard. Always `replace`: coming back to this page
 * would make a second copy.
 */
export default function CloneDemoPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <CloneDemoGate />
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

function CloneDemoGate() {
  const router = useRouter();
  const { error } = useToast();
  const { slug } = useParams<{ slug: string }>();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function run() {
      const user = await getCurrentUser();
      if (!user) {
        router.replace(authPath("/login", fromDemoPath(slug)));
        return;
      }
      try {
        const created = await cloneDemoInvitation(slug);
        if (!created) throw new Error("Não foi possível criar o convite a partir do modelo.");
        router.replace(`/dashboard/${created.id}`);
      } catch (err) {
        error(err instanceof Error ? err.message : "Não foi possível criar o convite a partir do modelo.");
        router.replace("/dashboard/new");
      }
    }
    run();
  }, [slug, router, error]);

  return <LoadingScreen />;
}
