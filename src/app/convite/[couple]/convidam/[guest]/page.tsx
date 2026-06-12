import { Metadata } from "next";
import { prisma } from "@/lib/db";
import { toClientInvitation } from "@/lib/db-utils";
import InviteClient from "../../../../invite/[id]/InviteClient";
import { type Invitation } from "@/lib/invitations";
import { Suspense, cache } from "react";
import { Loader2 } from "lucide-react";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";

interface Props {
  params: Promise<{ couple: string; guest: string }>;
}

const getGuestAndInvitationCached = cache(async (guestParam: string) => {
  const parts = guestParam.split("_");
  const uuid8 = parts[parts.length - 1];
  if (!uuid8) return null;
  try {
    const guest = await prisma.guest.findFirst({
      where: { id: { startsWith: uuid8 } },
      include: {
        invitation: {
          include: {
            payment: true
          }
        }
      }
    });
    return guest;
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { guest } = await params;
  const guestRecord = await getGuestAndInvitationCached(guest);
  
  if (!guestRecord || !guestRecord.invitation) {
    return {
      title: "Convite Não Encontrado | Vitana.rsvp",
      description: "Este convite de casamento não existe ou foi removido."
    };
  }

  const clientInv = toClientInvitation(guestRecord.invitation) as Invitation;
  const coupleNames = `${clientInv.brideName} & ${clientInv.groomName}`;
  const title = `Casamento de ${coupleNames} | Vitana.rsvp`;
  const description = clientInv.message || `Convidamo-lo a celebrar connosco este dia tão especial. Veja a data, local, mapa de mesas e confirme a sua presença.`;
  const shareImage = clientInv.splashImage || clientInv.brideImage || clientInv.groomImage || "https://vitanatoo.rsvp/images/default-share.jpg";

  return {
    title,
    description,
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

export default async function GuestShortInvitePage({ params }: Props) {
  const { guest } = await params;

  const guestRecord = await getGuestAndInvitationCached(guest);

  if (!guestRecord || !guestRecord.invitation) {
    return notFound();
  }

  const guestId = guestRecord.id;

  try {
    await prisma.guest.update({
      where: { id: guestId },
      data: { openedCount: { increment: 1 } }
    });
  } catch (e) {
    console.error("Error updating guest openedCount:", e);
  }

  const invitation = guestRecord.invitation;
  const session = await getSession();
  
  // Non-published invitations are only accessible to their owner
  if (invitation.status !== "PUBLISHED") {
    if (!session || invitation.userId !== session.user.id) {
      return notFound();
    }
  }

  const isOwner = session ? invitation.userId === session.user.id : false;
  const clientInv = toClientInvitation(invitation) as Invitation;

  return (
    <Suspense fallback={
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", background: "#0A0A0A" }}>
        <Loader2 size={36} className="spin" style={{ color: "#E0A96D" }} />
      </div>
    }>
      <InviteClient initialInvitation={clientInv} guestId={guestId} isOwner={isOwner} />
    </Suspense>
  );
}
