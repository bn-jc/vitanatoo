import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { deleteInvitationAssets } from "@/lib/r2";

export async function GET() {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const count = await prisma.invitation.count({
      where: {
        eventDate: {
          lt: thirtyDaysAgo
        }
      }
    });

    return NextResponse.json({ success: true, count });
  } catch (error: any) {
    console.error("Cleanup count error:", error);
    return NextResponse.json({ error: error.message || "Failed to count expired invitations" }, { status: 500 });
  }
}

export async function POST() {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Find all invitations to clean
    const expiredInvites = await prisma.invitation.findMany({
      where: {
        eventDate: {
          lt: thirtyDaysAgo
        }
      }
    });

    let cleanedCount = 0;

    for (const inv of expiredInvites) {
      // 1. Delete associated R2 assets
      try {
        await deleteInvitationAssets(inv);
      } catch (err) {
        console.error(`Failed to delete assets for invitation ${inv.id}:`, err);
      }

      // 2. Delete from DB (cascades to guests, tables, messages, payment)
      await prisma.invitation.delete({
        where: { id: inv.id }
      });

      cleanedCount++;
    }

    return NextResponse.json({ success: true, cleanedCount });
  } catch (error: any) {
    console.error("Cleanup execution error:", error);
    return NextResponse.json({ error: error.message || "Failed to delete expired invitations" }, { status: 500 });
  }
}
