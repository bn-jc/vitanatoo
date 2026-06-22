import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { toClientInvitation, toDbInvitation } from "@/lib/db-utils";
import { sanitizeObject } from "@/lib/sanitize";
import { getGracePeriodInfo } from "@/lib/grace-period";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const invitations = await prisma.invitation.findMany({
      where: { userId: session.user.id },
      orderBy: { updatedAt: 'desc' },
      include: { payment: true }
    });

    const clientInvitations = await Promise.all(invitations.map(async (inv: any) => {
      const clientInv = toClientInvitation(inv) as any;
      clientInv.gracePeriodInfo = await getGracePeriodInfo(inv);
      return clientInv;
    }));

    return NextResponse.json(clientInvitations);
  } catch (error) {
    console.error("Fetch invitations error:", error);
    return NextResponse.json({ error: "Erro ao carregar convites" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role === "ADMIN") {
    return NextResponse.json({ error: "Administradores não podem criar ou gerir convites." }, { status: 403 });
  }

  try {
    const rawData = await req.json();
    const data = sanitizeObject(rawData);
    const dbData = toDbInvitation(data);
    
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
    
    const invitation = await prisma.invitation.create({
      data: {
        ...dbData,
        isPaid: false,
        userId: session.user.id
      }
    });

    return NextResponse.json(toClientInvitation(invitation));
  } catch (error) {
    console.error("Create invitation error:", error);
    return NextResponse.json({ error: "Erro ao criar convite" }, { status: 500 });
  }
}
