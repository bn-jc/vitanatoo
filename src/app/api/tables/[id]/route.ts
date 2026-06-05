import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sanitizeObject } from "@/lib/sanitize";
import { softDeleteTable } from "@/lib/recycle-bin";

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
    const table = await prisma.table.findUnique({
      where: { id },
      include: { invitation: true }
    });
    if (!table || table.invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const tableData: any = {};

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
  } catch (error) {
    return NextResponse.json({ error: "Error" }, { status: 500 });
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
    const table = await prisma.table.findUnique({
      where: { id },
      include: { invitation: true }
    });
    if (!table || table.invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Soft delete the table
    await softDeleteTable(id, session.user.phone);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Error" }, { status: 500 });
  }
}
