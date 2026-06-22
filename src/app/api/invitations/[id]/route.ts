import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { toClientInvitation, toDbInvitation } from "@/lib/db-utils";
import { sanitizeObject } from "@/lib/sanitize";
import { deleteInvitationAssets } from "@/lib/r2";
import { getGracePeriodInfo } from "@/lib/grace-period";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  
  try {
    const invitation = await prisma.invitation.findUnique({
      where: { id },
      include: {
        payment: true
      }
    });

    if (!invitation) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const session = await getSession();

    // Non-published invitations are only accessible to their owner
    if (invitation.status !== "PUBLISHED") {
      if (!session || invitation.userId !== session.user.id) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
    }

    const isOwner = session && invitation.userId === session.user.id;
    const clientInv = toClientInvitation(invitation);

    const gracePeriodInfo = await getGracePeriodInfo(invitation);
    if (isOwner) {
      clientInv.gracePeriodInfo = gracePeriodInfo;
    } else if (gracePeriodInfo.isActive) {
      clientInv.isPaid = true;
    }

    // Only the owner should see who claimed the items
    if (!isOwner && clientInv.registryItems && Array.isArray(clientInv.registryItems)) {
      clientInv.registryItems = clientInv.registryItems.map((item: any) => {
        const { claimedBy, ...publicData } = item;
        return publicData;
      });
    }

    return NextResponse.json(clientInv);
  } catch (error) {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role === "ADMIN") {
    return NextResponse.json({ error: "Administradores não podem gerir convites." }, { status: 403 });
  }
  
  const { id } = await params;
  const rawData = await req.json();
  const data = sanitizeObject(rawData);

  try {
    const invitation = await prisma.invitation.findUnique({
      where: { id }
    });

    if (!invitation || invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dbData = toDbInvitation(data);

    if (data.galleryImages && Array.isArray(data.galleryImages)) {
      if (data.galleryImages.length > 4) {
        return NextResponse.json({ 
          error: "O número máximo de fotos na galeria é 4." 
        }, { status: 400 });
      }
    }
    
    if (dbData.eventDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const maxAdvanceDate = new Date(today);
      maxAdvanceDate.setDate(maxAdvanceDate.getDate() + 60);
      maxAdvanceDate.setHours(23, 59, 59, 999);
      
      const eventDateObj = new Date(dbData.eventDate);
      
      if (eventDateObj < today) {
        return NextResponse.json({ 
          error: "A data do evento não pode ser no passado." 
        }, { status: 400 });
      }
      
      if (eventDateObj > maxAdvanceDate) {
        return NextResponse.json({ 
          error: "A data do evento não pode ser superior a 60 dias de antecedência a partir de hoje." 
        }, { status: 400 });
      }
    }
    
    const updated = await prisma.invitation.update({
      where: { id },
      data: dbData
    });

    return NextResponse.json(toClientInvitation(updated));
  } catch (error) {
    console.error("Update error:", error);
    return NextResponse.json({ error: "Error updating" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role === "ADMIN") {
    return NextResponse.json({ error: "Administradores não podem gerir convites." }, { status: 403 });
  }

  const { id } = await params;

  try {
    const invitation = await prisma.invitation.findUnique({
      where: { id }
    });

    if (!invitation || invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Delete associated physical file assets from R2 storage
    await deleteInvitationAssets(invitation);

    // Hard delete the invitation record from database
    await prisma.invitation.delete({
      where: { id }
    });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Error deleting" }, { status: 500 });
  }
}
