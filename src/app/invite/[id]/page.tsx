import { Metadata } from "next";
import { prisma } from "@/lib/db";
import { toClientInvitation } from "@/lib/db-utils";
import InviteClient from "./InviteClient";
import { DEMO_ID, DEMO_INVITATION, type Invitation } from "@/lib/invitations";
import { Suspense, cache } from "react";
import { Loader2 } from "lucide-react";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getGracePeriodInfo } from "@/lib/grace-period";

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const getInvitationCached = cache(async (id: string) => {
  if (id === DEMO_ID || id === "demo") {
    return DEMO_INVITATION;
  }
  try {
    const invitation = await prisma.invitation.findUnique({
      where: { id },
      include: {
        payment: true
      }
    });
    return invitation;
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const invitation = await getInvitationCached(id);
  
  if (!invitation) {
    return {
      title: "Convite Não Encontrado | Vitana.rsvp",
      description: "Este convite de casamento não existe ou foi removido."
    };
  }

  const clientInv = (id === DEMO_ID || id === "demo" ? invitation : toClientInvitation(invitation)) as Invitation;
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

export default async function InvitePage({ params, searchParams }: Props) {
  const { id } = await params;
  const sParams = await searchParams;
  const guestId = typeof sParams.g === "string" ? sParams.g : undefined;

  // Await the update inside a try-catch block to prevent unhandled promise rejections crashing serverless workers
  if (guestId && id !== DEMO_ID && id !== "demo") {
    try {
      await prisma.guest.update({
        where: { id: guestId },
        data: { openedCount: { increment: 1 } },
      });
    } catch (e) {
      console.error("Error updating guest openedCount:", e);
    }
  }

  const invitation = await getInvitationCached(id);

  if (!invitation) {
    return notFound();
  }

  const session = await getSession();
  
  // Non-published invitations are only accessible to their owner
  if (invitation.status !== "PUBLISHED") {
    if (!session || invitation.userId !== session.user.id) {
      return notFound();
    }
  }

  const isOwner = session ? invitation.userId === session.user.id : false;

  const clientInv = (id === DEMO_ID || id === "demo" ? invitation : toClientInvitation(invitation)) as Invitation;

  if (id !== DEMO_ID && id !== "demo" && invitation) {
    const graceInfo = await getGracePeriodInfo(invitation);
    if (isOwner) {
      clientInv.gracePeriodInfo = graceInfo;
    } else if (graceInfo.isActive) {
      clientInv.isPaid = true;
    }
  }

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

