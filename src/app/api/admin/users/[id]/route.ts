import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { deleteInvitationAssets } from "@/lib/r2";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const { role } = await req.json();

    if (role !== "USER" && role !== "ADMIN" && role !== "ACCOUNTING") {
      return NextResponse.json({ error: "Função inválida" }, { status: 400 });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id },
      select: { role: true }
    });

    if (!targetUser) {
      return NextResponse.json({ error: "Utilizador não encontrado" }, { status: 404 });
    }

    // Block USER -> ADMIN promotions
    if (targetUser.role === "USER" && role === "ADMIN") {
      return NextResponse.json({ error: "Não é permitido promover utilizadores normais a administradores." }, { status: 400 });
    }

    // Prevent an admin from demoting themselves
    if (id === session.user.id && role !== "ADMIN") {
      return NextResponse.json({ error: "Você não pode alterar a sua própria função de administrador" }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role },
      select: {
        id: true,
        name: true,
        phone: true,
        role: true
      }
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Admin user role patch error:", error);
    return NextResponse.json({ error: "Failed to update role" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  // Prevent an admin from deleting themselves
  if (id === session.user.id) {
    return NextResponse.json({ error: "Você não pode eliminar o seu próprio utilizador" }, { status: 400 });
  }

  try {
    // 1. Fetch all invitations belonging to the user so we can delete their R2 media files
    const invitations = await prisma.invitation.findMany({
      where: { userId: id }
    });

    for (const inv of invitations) {
      await deleteInvitationAssets(inv);
    }

    // 2. Cascade delete the user from database
    await prisma.user.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin user delete error:", error);
    return NextResponse.json({ error: "Failed to delete user" }, { status: 500 });
  }
}
