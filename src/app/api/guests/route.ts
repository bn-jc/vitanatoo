import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sanitizeObject } from "@/lib/sanitize";
import { validateMozambicanPhone } from "@/lib/sms";
import { checkGuestLimit } from "@/lib/guest-limit";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const invitationId = searchParams.get("invitationId");
  
  if (!invitationId) return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });

  try {
    const invitation = await prisma.invitation.findUnique({ where: { id: invitationId } });
    if (!invitation || invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const guests = await prisma.guest.findMany({
      where: { invitationId },
      orderBy: { name: 'asc' }
    });
    return NextResponse.json(guests);
  } catch (error) {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const rawData = await req.json();
    const data = sanitizeObject(rawData);
    
    // Validate ownership of the invitation
    if (!data.invitationId) {
      return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });
    }
    const invitation = await prisma.invitation.findUnique({
      where: { id: data.invitationId }
    });
    if (!invitation || invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Validate guest limit constraint
    const guestCount = Number(data.count) || 1;
    const limitCheck = await checkGuestLimit(data.invitationId, guestCount);
    if (!limitCheck.allowed) {
      return NextResponse.json({ error: limitCheck.error }, { status: 403 });
    }

    // Phone validation and normalization
    if (data.phone !== undefined && data.phone !== null && data.phone !== "") {
      const phoneValidation = validateMozambicanPhone(String(data.phone));
      if (!phoneValidation.valid) {
        return NextResponse.json({ error: phoneValidation.error }, { status: 400 });
      }
      data.phone = phoneValidation.cleanPhone;
    } else {
      data.phone = null;
    }

    const guest = await prisma.guest.create({ data });
    return NextResponse.json(guest);
  } catch (error) {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
