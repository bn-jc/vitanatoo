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
import { birthdayTextFixes, validateInvitationTypeFields } from "@/lib/invitation-types";
import { ownerHandleFor } from "@/lib/owner-handle";
import { invitationCreationRefusal, publishRefusal } from "@/lib/plan-limits";

export async function GET() {
  const { session, response } = await requireSession();
  if (response) return response;

  try {
    const invitations = await prisma.invitation.findMany({
      where: { userId: session.user.id },
      orderBy: { updatedAt: 'desc' },
    });

    // Every guest's party size and answer, in one query, for the invitation
    // list's confirmed/pending line (a sum can't apply attendingCount).
    const parties = await prisma.guest.findMany({
      where: { invitationId: { in: invitations.map(inv => inv.id) } },
      select: { invitationId: true, status: true, count: true, attendingCount: true },
    });

    return NextResponse.json(invitations.map(inv => {
      const { total, confirmed, pending } = countPeople(parties.filter(g => g.invitationId === inv.id));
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
    const typeError = validateInvitationTypeFields(data);
    if (typeError) return NextResponse.json({ error: typeError }, { status: 400 });
    const refused = await invitationCreationRefusal(session.user.id, data.type);
    if (refused) return NextResponse.json(refused, { status: 403 });
    // A birthday sent without its own wording gets the birthday's, not the
    // database's wedding defaults ("Casamento" on the cover).
    Object.assign(data, birthdayTextFixes(data));
    const dbData = toDbInvitation(data);
    // The wizard publishes straight away; without a plan it starts as a draft.
    if (dbData.status === "PUBLISHED" && (await publishRefusal(session.user.id, data))) {
      dbData.status = "DRAFT";
    }
    dbData.slug = await generateUniqueEventSlug(data.title || "convite");
    dbData.previewCode = randomCode();

    const invitation = await prisma.invitation.create({
      data: {
        ...dbData,
        ownerHandle: await ownerHandleFor(session.user.id),
        userId: session.user.id
      } as unknown as Prisma.InvitationCreateInput
    });

    return NextResponse.json(toClientInvitation(invitation));
  } catch (error) {
    logError("Create invitation", error);
    return NextResponse.json({ error: "Erro ao criar convite" }, { status: 500 });
  }
}
