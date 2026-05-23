import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "CONFIRMED";

    const guests = await prisma.guest.findMany({
      where: status !== "ALL" ? { status } : undefined,
      include: {
        invitation: {
          select: {
            title: true,
            brideName: true,
            groomName: true,
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return NextResponse.json({ guests });
  } catch (error) {
    console.error("Failed to fetch admin guests:", error);
    return NextResponse.json({ error: "Failed to load guests" }, { status: 500 });
  }
}
