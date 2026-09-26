import { Metadata } from "next";
import InviteClient from "./InviteClient";
import NoScriptFallback from "@/components/invite/NoScriptFallback";
import { DEMO_INVITATIONS, DEMO_SLUG_REDIRECTS, getFirstName } from "@/lib/invitations";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { notFound, permanentRedirect } from "next/navigation";

interface Props {
  params: Promise<{ eventSlug: string }>;
}

/**
 * A real invitation is always reached at `/{eventSlug}/{guestSlug}` (see
 * [guestSlug]/page.tsx) — this bare top-level route only ever renders one
 * of the public demos (`demo`, `demo-mpingo`, etc., all in DEMO_INVITATIONS),
 * so the showcase templates work without needing a guest slug. Anything
 * else 404s here.
 */
function resolveDemo(eventSlug: string) {
  if (eventSlug in DEMO_INVITATIONS) {
    return { invitation: DEMO_INVITATIONS[eventSlug], indexable: eventSlug === "demo" };
  }
  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { eventSlug } = await params;
  const resolved = resolveDemo(eventSlug);

  if (!resolved) {
    return {
      title: "Convite Não Encontrado",
      description: "Este convite de casamento não existe ou foi removido.",
    };
  }

  const { invitation: clientInv, indexable } = resolved;
  const coupleNames = `${getFirstName(clientInv.groomName)} & ${getFirstName(clientInv.brideName)}`;
  const title = `Casamento de ${coupleNames}`;
  const description = clientInv.message || `Convidamo-lo a celebrar connosco este dia tão especial. Veja a data, local, mapa de mesas e confirme a sua presença.`;
  // Each demo's own generated card (src/app/og/[slug]/route.tsx): couple,
  // date, venue and template colors — not the photo every demo shares.
  const shareImage = `/og/${eventSlug}`;

  return {
    title,
    description,
    robots: indexable ? undefined : { index: false, follow: false },
    alternates: {
      canonical: `/${eventSlug}`,
    },
    openGraph: {
      title: `Casamento de ${coupleNames}`,
      description,
      type: "article",
      images: [
        {
          url: shareImage,
          width: 1200,
          height: 630,
          alt: `Casamento de ${coupleNames}`,
        }
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `Casamento de ${coupleNames}`,
      description,
      images: [shareImage],
    }
  };
}

export default async function DemoInvitePage({ params }: Props) {
  const { eventSlug } = await params;
  // A demo's old, pre-rename URL (e.g. /demo-onyx) → its current one.
  if (Object.hasOwn(DEMO_SLUG_REDIRECTS, eventSlug)) permanentRedirect(`/${DEMO_SLUG_REDIRECTS[eventSlug]}`);
  const resolved = resolveDemo(eventSlug);

  if (!resolved) {
    return notFound();
  }

  return (
    <>
      <NoScriptFallback invitation={resolved.invitation} />
      <Suspense fallback={
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", background: "#0A0A0A" }}>
          <Loader2 size={36} className="spin" style={{ color: "#E0A96D" }} />
        </div>
      }>
        <InviteClient initialInvitation={resolved.invitation} isOwner={false} demoSlug={eventSlug} />
      </Suspense>
    </>
  );
}
