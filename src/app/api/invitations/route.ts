import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/apiAuth";
import { toClientInvitation, toDbInvitation } from "@/lib/db-utils";
import { sanitizeObject } from "@/lib/sanitize";
import { generateUniqueEventSlug } from "@/lib/generateEventSlug";
import { randomCode } from "@/lib/random-code";
import { countPeople } from "@/lib/guests/headcount";
import { logError } from "@/lib/logger";

export async function GET() {
  const { session, response } = await requireSession();
  if (response) return response;

  try {
    const invitations = await prisma.invitation.findMany({
      where: { userId: session.user.id },
      orderBy: { updatedAt: 'desc' },
    });

    // People (sum of Guest.count) per invitation and RSVP status, in one
    // query, for the invitation list's confirmed/pending line.
    const peopleByStatus = await prisma.guest.groupBy({
      by: ["invitationId", "status"],
      where: { invitationId: { in: invitations.map(inv => inv.id) } },
      _sum: { count: true },
    });

    return NextResponse.json(invitations.map(inv => {
      const { total, confirmed, pending } = countPeople(
        peopleByStatus
          .filter(row => row.invitationId === inv.id)
          .map(row => ({ status: row.status, count: row._sum.count ?? 0 }))
      );
      const guestStats = { total, confirmed, pending };
      return { ...toClientInvitation(inv), guestStats };
    }));
  } catch (error) {
    logError("Fetch invitations", error);
    return NextResponse.json({ error: "Erro ao carregar convites" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const { session, response } = await requireSession();
  if (response) return response;

  try {
    const rawData = await req.json();
    const data = sanitizeObject(rawData);
    const dbData = toDbInvitation(data);
    dbData.slug = await generateUniqueEventSlug(data.title || "convite");
    dbData.previewCode = randomCode();

    const invitation = await prisma.invitation.create({
      data: {
        ...dbData,
        userId: session.user.id
      } as unknown as Prisma.InvitationCreateInput
    });

    return NextResponse.json(toClientInvitation(invitation));
  } catch (error) {
    logError("Create invitation", error);
    return NextResponse.json({ error: "Erro ao criar convite" }, { status: 500 });
  }
}
