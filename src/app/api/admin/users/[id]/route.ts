import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { deleteInvitationAssets } from "@/lib/r2";
import bcrypt from "bcryptjs";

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
    const { role, password } = await req.json();

    const targetUser = await prisma.user.findUnique({
      where: { id },
      select: { role: true }
    });

    if (!targetUser) {
      return NextResponse.json({ error: "Utilizador não encontrado" }, { status: 404 });
    }

    const updateData: any = {};

    // 1. If role is provided, validate and update it
    if (role !== undefined) {
      if (role !== "USER" && role !== "ADMIN" && role !== "ACCOUNTING") {
        return NextResponse.json({ error: "Função inválida" }, { status: 400 });
      }

      // Block USER -> ADMIN promotions
      if (targetUser.role === "USER" && role === "ADMIN") {
        return NextResponse.json({ error: "Não é permitido promover utilizadores normais a administradores." }, { status: 400 });
      }

      // Prevent an admin from demoting themselves
      if (id === session.user.id && role !== "ADMIN") {
        return NextResponse.json({ error: "Você não pode alterar a sua própria função de administrador" }, { status: 400 });
      }

      updateData.role = role;
    }

    // 2. If password is provided, validate and hash it
    if (password !== undefined) {
      if (typeof password !== "string" || password.length < 6) {
        return NextResponse.json({ error: "A palavra-passe deve ter pelo menos 6 caracteres" }, { status: 400 });
      }
      const hashedPassword = await bcrypt.hash(password, 10);
      updateData.password = hashedPassword;
    }

    // Check if there's anything to update
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "Nenhum dado fornecido para atualização" }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        phone: true,
        role: true
      }
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Admin user patch error:", error);
    return NextResponse.json({ error: "Failed to update user details" }, { status: 500 });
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
    // Fetch all invitations of the user to clean up their assets
    const userInvs = await prisma.invitation.findMany({
      where: { userId: id }
    });

    for (const inv of userInvs) {
      await deleteInvitationAssets(inv);
    }

    // Hard delete the user (Prisma/DB cascade handles database cleanup)
    await prisma.user.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Admin user delete error:", error);
    return NextResponse.json({ error: error.message || "Failed to delete user" }, { status: 500 });
  }
}
