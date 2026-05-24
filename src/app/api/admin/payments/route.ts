import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

// GET /api/admin/payments — list all payments
export async function GET() {
  const session = await getSession();
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "ACCOUNTING")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const payments = await prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, phone: true } },
        invitation: { select: { id: true, brideName: true, groomName: true, title: true } }
      }
    });
    return NextResponse.json(payments);
  } catch (error) {
    console.error("Admin payments list error:", error);
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
