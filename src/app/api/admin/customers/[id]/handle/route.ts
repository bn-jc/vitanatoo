import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { changeHandle } from "@/lib/change-handle";
import { logError, logInfo } from "@/lib/logger";

/** Changes a customer's address (`{ handle }`), from /admin; links already sent keep working (src/lib/change-handle.ts). */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  try {
    const result = await changeHandle(id, typeof body?.handle === "string" ? body.handle : "");
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    logInfo("Admin", `Cliente ${id}: endereço ${result.from ?? "(nenhum)"} → ${result.handle}.`);
    return NextResponse.json({ handle: result.handle });
  } catch (error) {
    logError("Change customer handle", error);
    return NextResponse.json({ error: "Erro ao mudar o endereço." }, { status: 500 });
  }
}
