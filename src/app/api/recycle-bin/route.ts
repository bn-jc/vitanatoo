import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { restoreItem, purgeItem } from "@/lib/recycle-bin";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const items = await prisma.deletedItem.findMany({
      where: {
        deletedBy: session.user.phone
      },
      orderBy: { deletedAt: "desc" }
    });
    return NextResponse.json(items);
  } catch (error) {
    return NextResponse.json({ error: "Error fetching recycle bin" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id, action } = await req.json();
    if (!id || !action) {
      return NextResponse.json({ error: "Parâmetros em falta" }, { status: 400 });
    }

    const item = await prisma.deletedItem.findUnique({
      where: { id }
    });

    if (!item) {
      return NextResponse.json({ error: "Item não encontrado na lixeira" }, { status: 404 });
    }

    // Owner check: Only allow the deleting user (or ADMIN) to restore/purge
    if (item.deletedBy !== session.user.phone && session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (action === "restore") {
      await restoreItem(id);
      return NextResponse.json({ success: true });
    } else if (action === "purge") {
      await purgeItem(id);
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ error: "Ação inválida" }, { status: 400 });
    }
  } catch (error: any) {
    console.error("Recycle bin action error:", error);
    return NextResponse.json({ error: error.message || "Failed to process request" }, { status: 500 });
  }
}
