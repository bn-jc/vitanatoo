import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/api-auth";
import { toClientInvitation, toDbInvitation } from "@/lib/db-utils";
import { sanitizeObject } from "@/lib/sanitize";
import { generateUniqueEventSlug } from "@/lib/generateEventSlug";

export async function GET() {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;
  const { session } = auth;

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
  const auth = await requireSession();
  if ("error" in auth) return auth.error;
  const { session } = auth;

  try {
    const rawData = await req.json();
    const data = sanitizeObject(rawData);
    const dbData = toDbInvitation(data);
    dbData.slug = await generateUniqueEventSlug(data.title || "convite");

    const invitation = await prisma.invitation.create({
      data: {
        ...dbData,
        userId: session.user.id
      }
    });

    return NextResponse.json(toClientInvitation(invitation));
  } catch (error) {
    console.error("Create invitation error:", error);
    return NextResponse.json({ error: "Erro ao criar convite" }, { status: 500 });
  }
}
