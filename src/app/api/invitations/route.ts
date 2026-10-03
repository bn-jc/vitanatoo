import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { toClientInvitation, toDbInvitation } from "@/lib/db-utils";
import { sanitizeObject } from "@/lib/sanitize";
import { generateUniqueEventSlug } from "@/lib/generateEventSlug";
import { randomCode } from "@/lib/random-code";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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
      const guestStats = { total: 0, confirmed: 0, pending: 0 };
      for (const row of peopleByStatus) {
        if (row.invitationId !== inv.id) continue;
        const people = row._sum.count ?? 0;
        guestStats.total += people;
        if (row.status === "CONFIRMED") guestStats.confirmed += people;
        if (row.status === "PENDING") guestStats.pending += people;
      }
      return { ...toClientInvitation(inv), guestStats };
    }));
  } catch (error) {
    console.error("Fetch invitations error:", error);
    return NextResponse.json({ error: "Erro ao carregar convites" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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
    console.error("Create invitation error:", error);
    return NextResponse.json({ error: "Erro ao criar convite" }, { status: 500 });
  }
}
