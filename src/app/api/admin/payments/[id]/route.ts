import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sanitizeObject } from "@/lib/sanitize";

// PUT /api/admin/payments/[id] — confirm or reject a payment
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "ACCOUNTING")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const rawData = await req.json();
  const { status, adminNote } = sanitizeObject(rawData);

  if (!["CONFIRMED", "REJECTED"].includes(status)) {
    return NextResponse.json({ error: "Status inválido." }, { status: 400 });
  }

  try {
    const payment = await prisma.payment.findUnique({ where: { id } });
    if (!payment) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Update payment status
    const updated = await prisma.payment.update({
      where: { id },
      data: { status, adminNote: adminNote || null }
    });

    // If confirmed: activate the invitation
    if (status === "CONFIRMED") {
      await prisma.invitation.update({
        where: { id: payment.invitationId },
        data: {
          isPaid: true,
          paidAt: new Date(),
          tier: payment.tier,
          status: "PUBLISHED"
        }
      });
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Admin payment update error:", error);
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
