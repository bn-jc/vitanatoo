import { Metadata } from "next";
import type { Invitation as PrismaInvitation } from "@prisma/client";
import { prisma } from "@/lib/db";
import { toClientInvitation, toPublicGuest, hideOwnerOnlyFields } from "@/lib/db-utils";
import { previewGuestSlug } from "@/lib/preview-link";
import InviteClient from "./InviteClient";
import NoScriptFallback from "@/components/invite/NoScriptFallback";
import EarlyTap from "@/components/invite/EarlyTap";
import { type Invitation, type Guest } from "@/lib/invitations";
import { inviteTitle } from "@/lib/couple-names";
import { Suspense, cache } from "react";
import { Loader2 } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { hideUnrevealedRegistry } from "@/lib/registry-reveal";
import { shareImagePath } from "@/lib/share-image";
import { isBirthday } from "@/lib/invitation-types";
import { getInstanceMode } from "@/lib/instance-mode";

/**
 * A guest's invitation, for both shapes of link: `/{event}/{guest}` on a
 * couple's own instance ([guestSlug]/page.tsx) and
 * `/{customer}/{event}/{guest}` on the shared app
 * ([guestSlug]/[guest]/page.tsx). Not a route itself.
 */
export interface InviteRef {
  /** The customer's handle on the shared app; null on a couple's instance. */
  customer: string | null;
  eventSlug: string;
  guestSlug: string;
}

interface ResolvedInvite {
  invitation: Invitation;
  guestId?: string;
  /** The guest's public fields, rendered into the page's first HTML so the
   * splash can greet them without a second request once the page loads. */
  guest?: Guest;
  isOwner: boolean;
  /** Where this link lives now, when it's from before the invitation moved to another customer's account. */
  movedTo?: string;
}

const getInvitationByEventSlugCached = cache(async (eventSlug: string) => {
  try {
    return await prisma.invitation.findUnique({ where: { slug: eventSlug }, include: { user: { select: { handle: true } } } });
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

const wasOwnedBy = cache(async (invitationId: string, handle: string) => {
  try {
    return !!(await prisma.invitationFormerHandle.findUnique({ where: { invitationId_handle: { invitationId, handle } } }));
  } catch {
    return false;
  }
});

/** The invitation as this viewer may see it: guests get neither the
 * not-yet-revealed registry nor the owner-only fields. */
function forViewer(invitation: PrismaInvitation, isOwner: boolean): Invitation {
  return hideOwnerOnlyFields(hideUnrevealedRegistry(toClientInvitation(invitation), isOwner), isOwner);
}

/**
 * Resolves a guest link to the invitation and guest it should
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
async function resolveInvite({ customer, eventSlug, guestSlug }: InviteRef): Promise<ResolvedInvite | null> {
  // Each deployment serves one shape of link only: with the customer on the
  // shared app, without it on a couple's instance.
  const mode = getInstanceMode();
  if (mode === "marketing" || (mode === "platform") !== (customer !== null)) return null;

  const found = await getInvitationByEventSlugCached(eventSlug);
  if (!found) return null;
  const { user, ...invitation } = found;
  // The owner's real handle, never the invitation's copy of it: a link
  // under someone else's name must not open.
  // Except a customer's who had the invitation before it was moved
  // (src/lib/move-invitation.ts): that link goes on to the owner's now.
  let movedTo: string | undefined;
  if (customer !== null && user.handle !== customer) {
    if (!user.handle || !(await wasOwnedBy(invitation.id, customer))) return null;
    movedTo = `/${user.handle}/${eventSlug}/${guestSlug}`;
  }

  const session = await getSession();

  if (invitation.previewCode && guestSlug === previewGuestSlug(invitation.previewCode)) {
    const isOwner = session ? invitation.userId === session.user.id : false;
    return { invitation: forViewer(invitation, isOwner), isOwner, movedTo };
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
    movedTo,
  };
}

export async function inviteMetadata(ref: InviteRef): Promise<Metadata> {
  const resolved = await resolveInvite(ref);

  if (!resolved) {
    return {
      title: "Convite Não Encontrado",
      description: "Este convite não existe ou foi removido.",
    };
  }

  if (resolved.movedTo) redirect(resolved.movedTo);

  const { invitation: clientInv } = resolved;
  const title = inviteTitle(clientInv);
  const description = clientInv.message || (isBirthday(clientInv)
    ? "Venha celebrar connosco. Veja a data, o local e confirme a sua presença."
    : `Convidamo-lo a celebrar connosco este dia tão especial. Veja a data, local, mapa de mesas e confirme a sua presença.`);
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

export async function InvitePage({ inviteRef }: { inviteRef: InviteRef }) {
  const resolved = await resolveInvite(inviteRef);

  if (!resolved) {
    return notFound();
  }
  if (resolved.movedTo) redirect(resolved.movedTo);

  // The guest's browser counts the visit (useCountGuestOpen), not this render:
  // link previews and reloads would count otherwise.
  const { invitation, guestId, guest, isOwner } = resolved;

  return (
    <>
      <NoScriptFallback invitation={invitation} />
      <EarlyTap />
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
