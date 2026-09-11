import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { toClientInvitation } from "@/lib/db-utils";
import { sanitizeObject } from "@/lib/sanitize";
import { isInvitationActive } from "@/lib/grace-period";
import type { RegistryItem } from "@/lib/invitations";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  
  try {
    const rawBody = await req.json();
    const body = sanitizeObject(rawBody);
    const { itemId, claimedBy, action, guestId } = body;

    if (!itemId) {
      return NextResponse.json({ error: "itemId is required" }, { status: 400 });
    }

    const invitation = await prisma.invitation.findUnique({
      where: { id }
    });

    if (!invitation) {
      return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
    }

    const session = await getSession();
    const isOwner = session && invitation.userId === session.user.id;

    let registryItems: RegistryItem[] = invitation.registryItems 
      ? JSON.parse(invitation.registryItems) 
      : [];

    const itemIndex = registryItems.findIndex((item) => item.id === itemId);
    if (itemIndex === -1) {
      return NextResponse.json({ error: "Item not found in registry" }, { status: 404 });
    }

    const item = registryItems[itemIndex];

    if (action === "claim") {
      const isActive = await isInvitationActive(invitation);
      if (!isActive && !isOwner) {
        let isTestGuest = false;
        if (guestId) {
          const oldestGuest = await prisma.guest.findFirst({
            where: { invitationId: invitation.id },
            orderBy: { createdAt: "asc" }
          });
          isTestGuest = oldestGuest?.id === guestId;
        }

        if (!isTestGuest) {
          return NextResponse.json({ error: "Este convite ainda não foi ativado." }, { status: 403 });
        }
      }
      if (item.claimed) {
        return NextResponse.json({ error: "Este item já está reservado." }, { status: 400 });
      }
      if (!claimedBy || !claimedBy.trim()) {
        return NextResponse.json({ error: "O nome de quem reserva é obrigatório." }, { status: 400 });
      }
      if (claimedBy.trim().length > 100) {
        return NextResponse.json({ error: "O nome não pode ter mais de 100 caracteres." }, { status: 400 });
      }
      item.claimed = true;
      item.claimedBy = claimedBy.trim();
    } else if (action === "unclaim") {
      // Unclaiming is restricted to the invitation owner
      if (!isOwner) {
        return NextResponse.json({ error: "Apenas o organizador pode anular uma reserva." }, { status: 403 });
      }

      item.claimed = false;
      delete item.claimedBy;
    } else {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    // Save back to db
    const updated = await prisma.invitation.update({
      where: { id },
      data: {
        registryItems: JSON.stringify(registryItems)
      }
    });

    // Sanitize output if returned to a non-owner (though this is a post request, we can just return the client invitation)
    const clientInv = toClientInvitation(updated);

    if (!isOwner && clientInv.registryItems && Array.isArray(clientInv.registryItems)) {
      clientInv.registryItems = clientInv.registryItems.map((item: any) => {
        const { claimedBy, ...publicData } = item;
        return publicData;
      });
    }

    return NextResponse.json(clientInv);
  } catch (error) {
    console.error("Registry claim error:", error);
    return NextResponse.json({ error: "Error updating registry claim" }, { status: 500 });
  }
}
