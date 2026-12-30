import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { logError } from "@/lib/logger";
import { sanitizeObject } from "@/lib/sanitize";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const rawData = await req.json();
  const data = sanitizeObject(rawData);

  try {
    const { response } = await requireOwnedEntity(
      () => prisma.table.findUnique({ where: { id }, include: { invitation: true } }),
      (table) => table.invitation.userId
    );
    if (response) return response;

    const tableData: Prisma.TableUpdateInput = {};

    if (data.name !== undefined) {
      if (typeof data.name !== "string" || data.name.trim().length < 1 || data.name.trim().length > 100) {
        return NextResponse.json({ error: "O nome da mesa deve ter entre 1 e 100 caracteres." }, { status: 400 });
      }
      tableData.name = data.name.trim();
    }

    if (data.capacity !== undefined) {
      const cap = Number(data.capacity);
      if (!Number.isInteger(cap) || cap < 1 || cap > 500) {
        return NextResponse.json({ error: "A capacidade da mesa deve ser um número entre 1 e 500." }, { status: 400 });
      }
      tableData.capacity = cap;
    }

    const updated = await prisma.table.update({
      where: { id },
      data: tableData
    });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const { response } = await requireOwnedEntity(
      () => prisma.table.findUnique({ where: { id }, include: { invitation: true } }),
      (table) => table.invitation.userId
    );
    if (response) return response;

    // Hard delete the table directly
    await prisma.table.delete({
      where: { id }
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    logError("Delete table", error);
    return NextResponse.json({ error: "Não foi possível apagar a mesa." }, { status: 500 });
  }
}
