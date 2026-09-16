import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { toClientInvitation, toDbInvitation } from "@/lib/db-utils";
import { sanitizeObject } from "@/lib/sanitize";
import { generateUniqueEventSlug } from "@/lib/generateEventSlug";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const invitations = await prisma.invitation.findMany({
      where: { userId: session.user.id },
      orderBy: { updatedAt: 'desc' },
    });

    return NextResponse.json(invitations.map(toClientInvitation));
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
