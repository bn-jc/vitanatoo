import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { moveInvitation } from "@/lib/move-invitation";
import { logError, logInfo } from "@/lib/logger";

/** Moves an invitation to another customer's account (`{ customerId }`), from /admin. See src/lib/move-invitation.ts. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const customerId: unknown = body?.customerId;
  if (typeof customerId !== "string" || !customerId) return NextResponse.json({ error: "Escolha o cliente." }, { status: 400 });
  try {
    const result = await moveInvitation(id, customerId);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    logInfo("Admin", `Convite ${id} movido do cliente ${result.from} para o cliente ${customerId}.`);
    return NextResponse.json({ ok: true });
  } catch (error) {
    logError("Move invitation", error);
    return NextResponse.json({ error: "Erro ao mover o convite." }, { status: 500 });
  }
}
