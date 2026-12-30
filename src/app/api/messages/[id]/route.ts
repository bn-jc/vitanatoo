import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { logError } from "@/lib/logger";
import { sanitizeObject } from "@/lib/sanitize";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const rawData = await req.json();
  const data = sanitizeObject(rawData);

  try {
    const { response } = await requireOwnedEntity(
      () => prisma.message.findUnique({ where: { id }, include: { invitation: true } }),
      (message) => message.invitation.userId
    );
    if (response) return response;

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
  } catch {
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
  const { id } = await params;

  try {
    const { response } = await requireOwnedEntity(
      () => prisma.message.findUnique({ where: { id }, include: { invitation: true } }),
      (message) => message.invitation.userId
    );
    if (response) return response;

    // Hard delete the message directly
    await prisma.message.delete({
      where: { id }
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    logError("Delete message", error);
    return NextResponse.json({ error: "Não foi possível apagar a mensagem." }, { status: 500 });
  }
}
