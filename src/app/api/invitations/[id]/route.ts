import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { toClientInvitation, toDbInvitation } from "@/lib/db-utils";
import { sanitizeObject } from "@/lib/sanitize";
import { softDeleteInvitation } from "@/lib/recycle-bin";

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

    // Non-published invitations are only accessible to their owner
    if (invitation.status !== "PUBLISHED") {
      const session = await getSession();
      if (!session || invitation.userId !== session.user.id) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
    }

    return NextResponse.json(toClientInvitation(invitation));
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

    if (invitation.eventDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const eventDate = new Date(invitation.eventDate);
      eventDate.setHours(0, 0, 0, 0);
      
      const diffTime = eventDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays < 60) {
        return NextResponse.json({ 
          error: "Não é permitido editar o convite quando faltam menos de 60 dias para o evento." 
        }, { status: 400 });
      }
    }

    const dbData = toDbInvitation(data);

    if (invitation.isPaid) {
      const brideNameChanged = dbData.brideName !== undefined && dbData.brideName !== invitation.brideName;
      const groomNameChanged = dbData.groomName !== undefined && dbData.groomName !== invitation.groomName;
      
      let eventDateChanged = false;
      if (dbData.eventDate !== undefined) {
        const currentDateStr = invitation.eventDate ? new Date(invitation.eventDate).toISOString().split('T')[0] : "";
        const newDateStr = dbData.eventDate ? new Date(dbData.eventDate).toISOString().split('T')[0] : "";
        if (currentDateStr !== newDateStr) {
          eventDateChanged = true;
        }
      }

      if (brideNameChanged || groomNameChanged || eventDateChanged) {
        return NextResponse.json({ 
          error: "Não é permitido alterar os noivos ou a data do casamento após o convite ser ativado/pago." 
        }, { status: 400 });
      }
    }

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
      maxAdvanceDate.setDate(maxAdvanceDate.getDate() + 90);
      maxAdvanceDate.setHours(23, 59, 59, 999);
      
      const eventDateObj = new Date(dbData.eventDate);
      
      if (eventDateObj < today) {
        return NextResponse.json({ 
          error: "A data do evento não pode ser no passado." 
        }, { status: 400 });
      }
      
      const diffTime = eventDateObj.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays < 60) {
        return NextResponse.json({ 
          error: "A data do evento deve ter antecedência mínima de 60 dias." 
        }, { status: 400 });
      }
      
      if (eventDateObj > maxAdvanceDate) {
        return NextResponse.json({ 
          error: "A data do evento não pode ser superior a 90 dias de antecedência a partir de hoje." 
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

    // Soft delete the invitation
    await softDeleteInvitation(id, session.user.phone);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Error deleting" }, { status: 500 });
  }
}
