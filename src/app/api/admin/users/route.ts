import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { sanitizeString } from "@/lib/sanitize";

export async function GET() {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // Fetch all users with their invitation counts
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        phone: true,
        name: true,
        role: true,
        createdAt: true,
        _count: {
          select: { invitations: true }
        }
      }
    });

    // Global platform metrics
    const totalUsers = await prisma.user.count();
    const totalInvitations = await prisma.invitation.count();
    const totalGuests = await prisma.guest.count();
    const confirmedGuests = await prisma.guest.count({
      where: { status: "CONFIRMED" }
    });

    return NextResponse.json({
      users,
      stats: {
        totalUsers,
        totalInvitations,
        totalGuests,
        confirmedGuests
      }
    });
  } catch (error) {
    console.error("Admin fetch error:", error);
    return NextResponse.json({ error: "Failed to load admin stats" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { name, phone, password } = await req.json();

    if (!name || !phone || !password) {
      return NextResponse.json({ error: "Todos os campos são obrigatórios" }, { status: 400 });
    }

    // Sanitize input
    const cleanName = sanitizeString(name);
    let cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.startsWith("258") && cleanPhone.length === 12) {
      cleanPhone = cleanPhone.slice(3);
    }

    const validPrefixes = ["82", "83", "84", "85", "86", "87"];
    const hasValidPrefix = validPrefixes.some(p => cleanPhone.startsWith(p));

    if (cleanPhone.length !== 9 || !hasValidPrefix) {
      return NextResponse.json({ error: "Telemóvel inválido. Apenas são permitidos números moçambicanos válidos." }, { status: 400 });
    }

    // Check if user already exists
    const existing = await prisma.user.findUnique({
      where: { phone: cleanPhone }
    });

    if (existing) {
      return NextResponse.json({ error: "Este telemóvel já está registado" }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newAdmin = await prisma.user.create({
      data: {
        phone: cleanPhone,
        name: cleanName,
        password: hashedPassword,
        role: "ADMIN"
      },
      select: {
        id: true,
        name: true,
        phone: true,
        role: true,
        createdAt: true,
        _count: {
          select: { invitations: true }
        }
      }
    });

    return NextResponse.json(newAdmin, { status: 201 });
  } catch (error) {
    console.error("Create admin error:", error);
    return NextResponse.json({ error: "Erro ao criar administrador" }, { status: 500 });
  }
}
