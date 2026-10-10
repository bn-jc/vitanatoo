import { Metadata } from "next";
import type { Invitation as PrismaInvitation } from "@prisma/client";
import { prisma } from "@/lib/db";
import { toClientInvitation, toPublicGuest, hideOwnerOnlyFields } from "@/lib/db-utils";
import { previewGuestSlug } from "@/lib/preview-link";
import InviteClient from "../InviteClient";
import NoScriptFallback from "@/components/invite/NoScriptFallback";
import { type Invitation, type Guest } from "@/lib/invitations";
import { inviteTitle } from "@/lib/couple-names";
import { Suspense, cache } from "react";
import { Loader2 } from "lucide-react";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getSession } from "@/lib/session";
import { hideUnrevealedRegistry } from "@/lib/registry-reveal";
import { shareImagePath } from "@/lib/share-image";
import { isBotUserAgent } from "@/lib/link-preview-bot";

interface Props {
  params: Promise<{ eventSlug: string; guestSlug: string }>;
}

interface ResolvedInvite {
  invitation: Invitation;
  guestId?: string;
  /** The guest's public fields, rendered into the page's first HTML so the
   * splash can greet them without a second request once the page loads. */
  guest?: Guest;
  isOwner: boolean;
}

const getInvitationByEventSlugCached = cache(async (eventSlug: string) => {
  try {
    return await prisma.invitation.findUnique({ where: { slug: eventSlug } });
  } catch {
    return null;
  }
});

const getGuestByInvitationAndSlugCached = cache(async (invitationId: string, guestSlug: string) => {
  try {
    return await prisma.guest.findUnique({ where: { invitationId_slug: { invitationId, slug: guestSlug } } });
  } catch {
    return null;
  }
});

/** The invitation as this viewer may see it: guests get neither the
 * not-yet-revealed registry nor the owner-only fields. */
function forViewer(invitation: PrismaInvitation, isOwner: boolean): Invitation {
  return hideOwnerOnlyFields(hideUnrevealedRegistry(toClientInvitation(invitation), isOwner), isOwner);
}

/**
 * Resolves `/{eventSlug}/{guestSlug}` to the invitation and guest it should
 * render. A user can own several invitations (e.g. a two-day wedding), so
 * `eventSlug` always resolves a specific one first; `guestSlug` is then
 * either "preview-{previewCode}" (an unpersonalized view of that
 * invitation, shareable and viewable by anyone with the link, logged in or
 * not — e.g. so the owner can send it to the other partner for review
 * before publishing; the random code keeps anyone from guessing it, and the
 * bare "/preview" of older versions no longer works) or a real guest's
 * slug, scoped to that invitation.
 * Returns null for anything that shouldn't render.
 */
async function resolveInvite(eventSlug: string, guestSlug: string): Promise<ResolvedInvite | null> {
  const invitation = await getInvitationByEventSlugCached(eventSlug);
  if (!invitation) return null;

  const session = await getSession();

  if (invitation.previewCode && guestSlug === previewGuestSlug(invitation.previewCode)) {
    const isOwner = session ? invitation.userId === session.user.id : false;
    return { invitation: forViewer(invitation, isOwner), isOwner };
  }

  const guest = await getGuestByInvitationAndSlugCached(invitation.id, guestSlug);
  if (!guest) return null;

  const isOwner = session ? invitation.userId === session.user.id : false;

  // Non-published invitations are only accessible to their owner.
  if (invitation.status !== "PUBLISHED" && !isOwner) return null;

  return {
    invitation: forViewer(invitation, isOwner),
    guestId: guest.id,
    guest: toPublicGuest(guest),
    isOwner,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { eventSlug, guestSlug } = await params;
  const resolved = await resolveInvite(eventSlug, guestSlug);

  if (!resolved) {
    return {
      title: "Convite Não Encontrado",
      description: "Este convite de casamento não existe ou foi removido.",
    };
  }

  const { invitation: clientInv } = resolved;
  const title = inviteTitle(clientInv);
  const description = clientInv.message || `Convidamo-lo a celebrar connosco este dia tão especial. Veja a data, local, mapa de mesas e confirme a sua presença.`;
  // The cover cut to 1200×630 at the couple's focus point (src/app/og/cover).
  const shareImage = clientInv.splashImage
    ? shareImagePath(clientInv)
    : clientInv.brideImage || clientInv.groomImage || "/opengraph-image";

  return {
    title,
    description,
    // Every real guest link and the preview link are kept out of
    // search via a noindex meta tag — there's no static path prefix to
    // block them by in robots.txt, since {eventSlug} is user-chosen text.
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      type: "article",
      images: [
        {
          url: shareImage,
          width: 1200,
          height: 630,
          alt: title,
        }
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImage],
    }
  };
}

export default async function InvitePage({ params }: Props) {
  const { eventSlug, guestSlug } = await params;
  const resolved = await resolveInvite(eventSlug, guestSlug);

  if (!resolved) {
    return notFound();
  }

  const { invitation, guestId, guest, isOwner } = resolved;

  // Count a view only when a guest opened their link: not the owner checking
  // it, nor WhatsApp & co. fetching it to draw the preview when it's sent.
  if (guestId && !isOwner && !isBotUserAgent((await headers()).get("user-agent"))) {
    // Await the update inside a try-catch block to prevent unhandled promise rejections crashing serverless workers
    try {
      await prisma.guest.update({
        where: { id: guestId },
        data: { openedCount: { increment: 1 } },
      });
    } catch (e) {
      console.error("Error updating guest openedCount:", e);
    }
  }

  return (
    <>
      <NoScriptFallback invitation={invitation} />
      <Suspense fallback={
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", background: "#0A0A0A" }}>
          <Loader2 size={36} className="spin" style={{ color: "#E0A96D" }} />
        </div>
      }>
        <InviteClient initialInvitation={invitation} guestId={guestId} initialGuest={guest} isOwner={isOwner} />
      </Suspense>
    </>
  );
}
