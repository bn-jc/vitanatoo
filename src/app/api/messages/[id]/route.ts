import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sanitizeObject } from "@/lib/sanitize";
import { softDeleteMessage } from "@/lib/recycle-bin";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const rawData = await req.json();
  const data = sanitizeObject(rawData);

  try {
    const message = await prisma.message.findUnique({
      where: { id },
      include: { invitation: true }
    });
    if (!message || message.invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Whitelist: only the `approved` field is allowed to be patched via this endpoint
    if (data.approved === undefined) {
      return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
    }
    if (typeof data.approved !== "boolean") {
      return NextResponse.json({ error: "Campo 'approved' deve ser um valor booleano." }, { status: 400 });
    }

    const updated = await prisma.message.update({
      where: { id },
      data: { approved: data.approved }
    });
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return PATCH(req, { params });
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const message = await prisma.message.findUnique({
      where: { id },
      include: { invitation: true }
    });
    if (!message || message.invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Soft delete the message
    await softDeleteMessage(id, session.user.phone);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Error" }, { status: 500 });
  }
}
