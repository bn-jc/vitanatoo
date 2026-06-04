import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { restoreItem, purgeItem } from "@/lib/recycle-bin";

export async function GET() {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const items = await prisma.deletedItem.findMany({
      orderBy: { deletedAt: "desc" }
    });
    return NextResponse.json(items);
  } catch (error) {
    return NextResponse.json({ error: "Error fetching admin recycle bin" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id, action } = await req.json();
    if (action === "purge_all_files") {
      const fileItems = await prisma.deletedItem.findMany({
        where: { type: "FILE" }
      });
      for (const item of fileItems) {
        await purgeItem(item.id);
      }
      return NextResponse.json({ success: true, count: fileItems.length });
    }

    if (!id || !action) {
      return NextResponse.json({ error: "Parâmetros em falta" }, { status: 400 });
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
    console.error("Admin recycle bin action error:", error);
    return NextResponse.json({ error: error.message || "Failed to process request" }, { status: 500 });
  }
}
