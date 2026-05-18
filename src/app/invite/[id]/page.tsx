import { Metadata } from "next";
import { prisma } from "@/lib/db";
import { toClientInvitation } from "@/lib/db-utils";
import InviteClient from "./InviteClient";
import { DEMO_ID } from "@/lib/invitations";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  
  if (id === DEMO_ID) {
    return {
      title: "Vitana Premium - Sarah & Michael",
      description: "Convidamo-lo a celebrar connosco este dia tão especial. Veja a data, local, mapa de mesas e confirme a sua presença.",
      openGraph: {
        title: "Casamento de Sarah & Michael",
        description: "Participe no nosso casamento especial - Veja todos os detalhes e confirme a presença online.",
        images: ["https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-splash.jpg"],
      }
    };
  }

  try {
    const invitation = await prisma.invitation.findUnique({
      where: { id }
    });

    if (!invitation) {
      return {
        title: "Convite Não Encontrado | Vitana.rsvp",
        description: "Este convite de casamento não existe ou foi removido."
      };
    }

    const clientInv = toClientInvitation(invitation);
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
  } catch {
    return {
      title: "Convite de Casamento | Vitana.rsvp",
      description: "Crie e partilhe o seu convite de casamento digital premium."
    };
  }
}

export default async function InvitePage() {
  return (
    <Suspense fallback={
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", background: "#0A0A0A" }}>
        <Loader2 size={36} className="spin" style={{ color: "#E0A96D" }} />
      </div>
    }>
      <InviteClient />
    </Suspense>
  );
}
