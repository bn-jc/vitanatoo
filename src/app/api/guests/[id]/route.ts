import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sanitizeObject } from "@/lib/sanitize";
import { softDeleteGuest } from "@/lib/recycle-bin";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const rawData = await req.json();
  const data = sanitizeObject(rawData);

  try {
    const guest = await prisma.guest.findUnique({
      where: { id },
      include: { invitation: true }
    });

    if (!guest) {
      return NextResponse.json({ error: "Guest not found" }, { status: 404 });
    }

    const session = await getSession();
    if (!session) {
      // Public guest RSVP flow: only allow updating status and count
      const allowedKeys = ["status", "count"];
      const keysToUpdate = Object.keys(data).filter(k => data[k] !== undefined);
      const isPublicRsvpUpdate = keysToUpdate.every(k => allowedKeys.includes(k));
      
      if (!isPublicRsvpUpdate) {
        return NextResponse.json({ error: "Unauthorized field update" }, { status: 401 });
      }

      if (!guest.invitation.isPaid) {
        const oldestGuest = await prisma.guest.findFirst({
          where: { invitationId: guest.invitationId },
          orderBy: { createdAt: "asc" }
        });
        const isTestGuest = oldestGuest?.id === guest.id;

        if (!isTestGuest) {
          return NextResponse.json({ error: "Este convite ainda não foi ativado." }, { status: 403 });
        }
      }

      // Check RSVP Deadline
      let deadline: Date | null = null;
      if (guest.invitation.rsvpDeadlineDate) {
        deadline = new Date(guest.invitation.rsvpDeadlineDate);
      } else if (guest.invitation.eventDate) {
        const eventDate = new Date(guest.invitation.eventDate);
        deadline = new Date(eventDate.getTime() - 7 * 24 * 60 * 60 * 1000);
      }

      if (deadline && new Date() > deadline) {
        return NextResponse.json({ 
          error: "RSVP_DEADLINE_PASSED", 
          message: "O período de confirmação de presença (RSVP) já encerrou." 
        }, { status: 400 });
      }

      // Restrict update data to only status and count, and validate values
      const restrictedData: any = {};
      
      if (data.status !== undefined) {
        const allowedStatuses = ["CONFIRMED", "DECLINED", "PENDING"];
        if (!allowedStatuses.includes(data.status)) {
          return NextResponse.json({ error: "Status de confirmação inválido" }, { status: 400 });
        }
        restrictedData.status = data.status;
      }

      if (data.count !== undefined) {
        const countNum = Number(data.count);
        if (!Number.isInteger(countNum) || countNum < 0 || countNum > 30) {
          return NextResponse.json({ error: "Quantidade de convidados inválida" }, { status: 400 });
        }
        restrictedData.count = countNum;
      }

      const updated = await prisma.guest.update({
        where: { id },
        data: restrictedData
      });
      return NextResponse.json(updated);
    }

    // Authenticated owner flow: verify ownership, then whitelist allowed fields
    if (guest.invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, phone, count, status, tableId } = data;
    const updated = await prisma.guest.update({
      where: { id },
      data: { name, phone, count, status, tableId }
    });
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const guest = await prisma.guest.findUnique({
      where: { id },
      include: { invitation: true }
    });
    if (!guest || guest.invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Soft delete the guest
    await softDeleteGuest(id, session.user.phone);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Error" }, { status: 500 });
  }
}
