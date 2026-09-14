import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { toClientInvitation, toDbInvitation } from "@/lib/db-utils";
import { sanitizeObject } from "@/lib/sanitize";
import { deleteInvitationAssets } from "@/lib/storage";
import { slugifyName, RESERVED_SLUGS } from "@/lib/slug";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const invitation = await prisma.invitation.findUnique({
      where: { id }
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

    if (typeof data.slug === "string") {
      const candidate = slugifyName(data.slug, "convite");
      if (RESERVED_SLUGS.has(candidate)) {
        return NextResponse.json({
          error: "Este URL não está disponível. Escolha outro."
        }, { status: 400 });
      }
      const collision = await prisma.invitation.findUnique({ where: { slug: candidate } });
      if (collision && collision.id !== id) {
        return NextResponse.json({
          error: "Este URL já está em uso por outro convite."
        }, { status: 400 });
      }
      data.slug = candidate;
    }

    const dbData = toDbInvitation(data);

    if (dbData.eventDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const eventDateObj = new Date(dbData.eventDate);
      if (eventDateObj < today) {
        return NextResponse.json({
          error: "A data do evento não pode ser no passado."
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

  const { id } = await params;

  try {
    const invitation = await prisma.invitation.findUnique({
      where: { id }
    });

    if (!invitation || invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Delete associated physical file assets from object storage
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
